/* Physics Hub 6.2.5.23 — Focus Mode / Exam Runner visibility repair.
   Uses the existing two-column parser, existing quiz UI, current profile/roster RPCs,
   and the existing sanitized student assignment view. No SQL/schema changes. */
(function (window, document) {
  'use strict';
  if (!window || !document) return;

  // Defensive global: page 12 and Realtime 36 can be loaded independently in old open tabs.
  if (!Array.isArray(window.classTeachersData)) window.classTeachersData = [];
  var classTeachersData = window.classTeachersData;
  try { if (typeof window.classTeachersData === 'undefined') window.classTeachersData = classTeachersData; } catch (_) {}

  // Core 03 exposes this singleton on window; retain a lexical fallback for
  // older open tabs where that bridge has not yet been refreshed.
  function hv47GetSupabaseDB() {
    var db = window.SupabaseDB || (typeof SupabaseDB !== 'undefined' ? SupabaseDB : null);
    if (db && !window.SupabaseDB) window.SupabaseDB = db;
    if (db && !db.client && typeof db.init === 'function') {
      try { db.init(); } catch (error) { console.warn('[PhysicsHub] Supabase lazy init failed', error); }
    }
    return db;
  }

  // Prefer the application's top-level lexical bindings. Top-level `let`/`const`
  // are not properties of window, so a window-only lookup can make a valid exam
  // appear missing and prevent the Azota runner from opening.
  function hv47GetAssignments() {
    try {
      if (typeof assignmentsData !== 'undefined' && Array.isArray(assignmentsData)) return assignmentsData;
    } catch (_) {}
    return Array.isArray(window.assignmentsData) ? window.assignmentsData : [];
  }
  function hv47GetSubmissions() {
    try {
      if (typeof submissionsData !== 'undefined' && Array.isArray(submissionsData)) return submissionsData;
    } catch (_) {}
    return Array.isArray(window.submissionsData) ? window.submissionsData : [];
  }
  function hv47GetAssignmentContext() {
    try {
      if (typeof currentAssignmentContext !== 'undefined' && currentAssignmentContext != null) return currentAssignmentContext;
    } catch (_) {}
    return window.currentAssignmentContext || null;
  }
  function hv47SetAssignmentContext(value) {
    try { if (typeof currentAssignmentContext !== 'undefined') currentAssignmentContext = value; } catch (_) {}
    window.currentAssignmentContext = value;
    return value;
  }
  function hv47CurrentAssignmentId() { return hv47GetAssignmentContext(); }

  function hv47NormType(value) {
    return String(value || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function hv47QuestionKind(q) {
    var t = hv47NormType(q && (q.type || q.legacyType || q.kind));
    if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MCQ', 'TRAC_NGHIEM', 'TRAC_NGHIEM_1_DAP_AN', 'TRAC_NGHIEM_NHIEU_DAP_AN'].includes(t)) return 'mcq';
    if (['TRUE_FALSE', 'TRUEFALSE', 'TF', 'DUNG_SAI'].includes(t)) return 'tf';
    if (['SHORT_ANSWER', 'SHORTANSWER', 'FILL', 'FILL_IN', 'FILL_IN_THE_BLANK', 'NUMERIC_ANSWER', 'TRA_LOI_NGAN'].includes(t)) return 'short';
    if (['ESSAY', 'TU_LUAN', 'TU_LUAN_KHTN', 'TU_LUAN_VAT_LI', 'LONG_ANSWER'].includes(t)) return 'essay';
    // Unknown question labels still stay in the runner; infer by their structural shape.
    if (q && (Array.isArray(q.subitems) || Array.isArray(q.statements))) return 'tf';
    if (q && Array.isArray(q.options) && q.options.length) return 'mcq';
    return 'essay';
  }
  function hv47StripKeys(value) {
    if (Array.isArray(value)) return value.map(hv47StripKeys);
    if (!value || typeof value !== 'object') return value;
    var denied = /^(?:correct|correct_answers|correct_answer|correctAnswer|is_correct|isCorrect|answer|answer_key|answerKey|grading|solution|teacherFeedback|explanation|aiAnswer|aiExplanation|key)$/i;
    var out = {};
    Object.keys(value).forEach(function (key) {
      if (denied.test(key)) return;
      var next = hv47StripKeys(value[key]);
      if (next !== undefined) out[key] = next;
    });
    return out;
  }
  function hv47IsMixed(a) {
    var t = hv47NormType(a && a.type);
    return ['HON_HOP', 'MIXED', 'EXAM_3_PART', 'EXAM3PART', 'EXAM_3_PARTS', 'EXAM_3PART'].includes(t);
  }
  var hv47ImageUrlCache = new Map();
  function hv47Escape(value) { return typeof window.escapeHtml === 'function' ? window.escapeHtml(String(value == null ? '' : value)) : String(value == null ? '' : value).replace(/[&<>\"]/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]); }); }
  function hv47SourceImages(assignment) {
    var a=assignment||{},config=a.examConfig||a.exam_config||{},items=[];
    [config.sourceImages,a.sourceImages,a.attachments,config.attachments].forEach(function(list){if(Array.isArray(list))items=items.concat(list);});
    var maps=[a.sourceImageRefs,config.sourceImageRefs];
    maps.forEach(function(map){if(map&&typeof map==='object'&&!Array.isArray(map))Object.keys(map).forEach(function(id){var value=map[id];items.push(typeof value==='string'?{id:id,parserImageId:id,path:value,bucket:'assessment-files'}:Object.assign({id:id,parserImageId:id,bucket:'assessment-files'},value||{}));});});
    var byId=new Map();items.forEach(function(im){
      if(!im)return;
      var id=String(im.id||im.parserImageId||im.sourceId||''),name=String(im.name||im.path||''),type=String(im.type||im.mime||''),isWmf=/\.wmf(?:$|[?#])/i.test(name)||/wmf/i.test(type);
      var mathLatex=String(im.mathLatex||'').trim(),dataUrl=String(im.dataUrl||''),url=String(im.url||im.src||''),hasDataUrl=/^data:image\//i.test(dataUrl),hasUrl=/^https?:\/\//i.test(url);
      // WMF cannot be displayed by browsers, but a MathType equation extracted
      // from that OLE object is valid content and must never be discarded.
      if(!id||(isWmf&&!mathLatex&&!hasDataUrl&&!hasUrl))return;
      byId.set(id,Object.assign({},byId.get(id)||{},im,{id:id}));
    });
    return Array.from(byId.values());
  }
  function hv47ImageSourceSync(image) {
    if(!image)return '';
    var data=String(image.dataUrl||'');if(/^data:image\/(?:png|jpe?g|gif|webp|bmp|tiff?|svg\+xml);base64,/i.test(data))return data;
    var url=String(image.url||image.src||'');return /^https?:\/\//i.test(url)?url:'';
  }
  function hv47SpaceMathBoundaries(value){return String(value==null?'':value).replace(/(?<!\\)(\$\$?[^$\r\n]+?\$\$?)/g,function(formula,match,offset,source){var before=source[offset-1]||'',after=source[offset+formula.length]||'';return (/[A-Za-z0-9À-ỹ]/.test(before)?' ':'')+formula+(/[A-Za-z0-9À-ỹ]/.test(after)?' ':'');});}
  function hv47RichHTML(value, assignment) {
    var source=String(value==null?'':value),images=hv47SourceImages(assignment),out='',last=0,match,re=/\[img:\$([^$]+)\$\]/gi;
    while((match=re.exec(source))){
      var id=String(match[1]),image=images.find(function(item){return String(item.id||item.parserImageId||'')===id;});
      var beforeText=hv47SpaceMathBoundaries(source.slice(last,match.index));out+=(typeof window.hvExamTextRichHTML==='function'?window.hvExamTextRichHTML(beforeText):hv47Escape(beforeText).replace(/\n/g,'<br>'));
      if(image&&String(image.mathLatex||'').trim()){
        // MathType OLE/WMF tokens are equations, not missing raster images.
        // Render their LaTeX immediately; hv47RenderRichMedia runs KaTeX on the
        // inserted DOM before waiting for any private Storage image URLs.
        if(typeof window.hvExamMathSourceHTML==='function')out+=' '+window.hvExamMathSourceHTML(String(image.mathLatex).trim(),false)+' ';
        else out+=' '+hv47Escape('$'+String(image.mathLatex).trim().replace(/^\$+|\$+$/g,'')+'$')+' ';
      } else {
        var src=hv47ImageSourceSync(image);
        if(src)out+='<img src="'+hv47Escape(src)+'" alt="Hình trong đề" class="max-w-full rounded-lg my-2" loading="lazy">';
        else out+='<span class="hv-student-image-pending" data-hv-image-id="'+hv47Escape(id)+'" aria-label="Hình trong đề">Đang tải hình…</span>';
      }
      last=re.lastIndex;
    }
    var tailText=hv47SpaceMathBoundaries(source.slice(last));out+=(typeof window.hvExamTextRichHTML==='function'?window.hvExamTextRichHTML(tailText):hv47Escape(tailText).replace(/\n/g,'<br>'));
    return out;
  }
  window.hvQuizRichHTML=hv47RichHTML;
  window.hvStudentRenderRichHTML=hv47RichHTML;
  function hv47ResolveImageUrl(image) {
    var direct=hv47ImageSourceSync(image);if(direct)return Promise.resolve(direct);
    if(!image||!image.path)return Promise.resolve('');
    var bucket=String(image.bucket||'assessment-files'),path=String(image.path),key=bucket+'|'+path;
    if(hv47ImageUrlCache.has(key))return hv47ImageUrlCache.get(key);
    var promise=(async function(){
      var db=hv47GetSupabaseDB(),client=db&&db.client;if(!client||!client.storage)return '';
      var result=await client.storage.from(bucket).createSignedUrl(path,3600);
      if(result&&result.error)throw result.error;
      return String(result&&result.data&&result.data.signedUrl||'');
    })().catch(function(error){console.warn('[PhysicsHub] Student inline image could not be signed',error);return '';});
    hv47ImageUrlCache.set(key,promise);return promise;
  }
  async function hv47RenderRichMedia(root,assignment) {
    if(!root)return;
    // Kick off KaTeX immediately after innerHTML insertion; do not make formulas
    // wait for private Storage signed-URL requests for images.
    var initialMath=(typeof window.hvRenderExamMath==='function'?window.hvRenderExamMath(root):Promise.resolve(false));
    var images=hv47SourceImages(assignment),pending=Array.from(root.querySelectorAll('.hv-student-image-pending[data-hv-image-id]'));
    await Promise.all(pending.map(async function(node){
      var id=String(node.getAttribute('data-hv-image-id')||''),image=images.find(function(item){return String(item.id||item.parserImageId||'')===id;});
      var src=await hv47ResolveImageUrl(image);
      if(!node.isConnected)return;
      if(src&&/^https?:\/\//i.test(src)){var img=document.createElement('img');img.src=src;img.alt='Hình trong đề';img.loading='lazy';img.className='max-w-full rounded-lg my-2';img.style.cssText='display:block;max-width:100%;max-height:480px;object-fit:contain;margin:8px auto;border-radius:8px';node.replaceWith(img);}
      else {node.textContent='Không tải được hình đính kèm';node.classList.add('hv-student-image-error');}
    }));
    try{await initialMath;}catch(_){}
    if(typeof window.hvRenderExamMath==='function')await window.hvRenderExamMath(root);
    else if(typeof window.renderMathInElement==='function'){try{window.renderMathInElement(root,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:true,strict:'ignore'});}catch(_){} }
  }
  window.hvStudentRenderRichMedia=hv47RenderRichMedia;
  function hv47Rich(value, assignment) { return hv47RichHTML(value || '', assignment); }
  function hv47TableHTML(tables,assignment){
    return (Array.isArray(tables)?tables:[]).map(function(table,ti){var rows=Array.isArray(table&&table.rows)?table.rows:[];if(!rows.length)return '';var cell=function(value,header){return '<'+(header?'th':'td')+' style=\"border:1px solid #cbd5e1;padding:7px 10px;text-align:center;vertical-align:middle;white-space:pre-wrap;min-width:54px;'+(header?'background:#eef5f8;color:#173548;font-weight:800;':'background:#fff;color:#263b49;')+'\">'+hv47Rich(value,assignment)+'</'+(header?'th':'td')+'>';};return '<div class=\"hv-exam-table-scroll\" role=\"region\" aria-label=\"Bảng số liệu '+(ti+1)+'\" tabindex=\"0\" style=\"max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin:10px 0 14px;border:1px solid #cbd5e1;border-radius:10px;background:#fff\"><table style=\"border-collapse:collapse;width:max-content;min-width:100%;font-size:12px;line-height:1.55\"><thead><tr>'+(rows[0]||[]).map(function(x){return cell(x,true);}).join('')+'</tr></thead><tbody>'+rows.slice(1).map(function(row){return '<tr>'+(Array.isArray(row)?row:[row]).map(function(x){return cell(x,false);}).join('')+'</tr>';}).join('')+'</tbody></table></div>';}).join('');
  }
  function hv47BuildQuestionModel(assignment) {
    var a = assignment;
    if (!a || typeof a !== 'object') return [];
    if (Array.isArray(a.questions) && a.questions.length) {
      var questions = a.questions;
      // Student-safe client-side guard for older rows whose questions were saved before answer stripping.
      if (window.isStudentRole && window.isStudentRole()) {
        questions = hv47StripKeys(questions);
        a.questions = questions;
      }
      var mcqs = [], tfs = [], shorts = [], cards = [];
      var sectionCounters={mcq:0,tfGroup:0,short:0,essay:0};
      questions.forEach(function (q, qi) {
        if (!q || typeof q !== 'object') return;
        var kind = hv47QuestionKind(q);
        var points = Math.max(.25, Math.min(10, Number(q.points) || 1));
        var parserSeq = Number.isInteger(q._parserSeq) ? q._parserSeq : qi;
        if (kind === 'mcq') {
          var options = (Array.isArray(q.options) ? q.options : []).map(function (option, oi) {
            if (typeof option === 'string') return option;
            return String(option && (option.content || option.text || option.value) || '');
          });
          var index = mcqs.length;
          mcqs.push({ text: String(q.text || q.stem || ''), options: options, multipleCorrect: hv47NormType(q.type) === 'MULTIPLE_CHOICE' || !!q.multipleCorrect, points: points, tables:q.tables||[], parserSeq: parserSeq, parserCardKey: q.id || null });
          cards.push({ kind: 'mcq', section: 'mcq', sectionNumber: ++sectionCounters.mcq, index: index, label: 'Câu ' + sectionCounters.mcq, text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'tf') {
          var sourceItems = Array.isArray(q.subitems) ? q.subitems : (Array.isArray(q.statements) ? q.statements : []);
          // Older assignment JSON may have only flattened tfs; match by parserSeq/card key.
          if (!sourceItems.length) {
            sourceItems = (Array.isArray(a.tfs) ? a.tfs : []).filter(function (item) {
              return (Number.isInteger(item.parserSeq) && item.parserSeq === parserSeq) || (q.id && String(item.parserCardKey || '') === String(q.id));
            }).map(function (item) { return { label: item.statementLabel, content: item.text, is_correct: null }; });
          }
          var indices = [];
          sourceItems.forEach(function (item, si) {
            var idx = tfs.length;
            tfs.push({ text: String(item && (item.content || item.text) || ''), parentText: String(q.text || q.stem || ''), parentTables:si===0?(q.tables||[]):[], sharedContext: String(q.shared_context || q.sharedContext || q.group_context || ''), statementLabel: String(item && item.label || String.fromCharCode(97 + si)), correct: null, points: points, parserSeq: parserSeq, parserStatementIndex: si, parserCardKey: q.id || null });
            indices.push(idx);
          });
          cards.push({ kind: 'tfGroup', section: 'tfGroup', sectionNumber: ++sectionCounters.tfGroup, indices: indices, label: 'Câu ' + sectionCounters.tfGroup, text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'short') {
          var si = shorts.length;
          shorts.push({ text: String(q.text || q.stem || ''), sharedContext: String(q.shared_context || q.sharedContext || q.group_context || ''), tables:q.tables||[], points: points, correctAnswer: '', parserSeq: parserSeq, parserCardKey: q.id || null });
          cards.push({ kind: 'short', section: 'short', sectionNumber: ++sectionCounters.short, index: si, label: 'Câu ' + sectionCounters.short, text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'essay') {
          cards.push({ kind: 'essay', section: 'essay', sectionNumber: ++sectionCounters.essay, index: sectionCounters.essay - 1, label: 'Câu ' + sectionCounters.essay, text: q.text || q.stem || '', question: q, parserSeq: parserSeq });
        }
      });
      a.mcqs = mcqs;
      a.tfs = tfs;
      a.shortAnswers = shorts;
      a.__hvRunnerQuestionRefs = cards;
      return cards;
    }
    return null;
  }

  // Every canonical question payload, even a pure essay AST, routes to the Exam Runner.
  var hv47OldIsQuiz = window.hvIsQuizAssignment;
  window.hvIsQuizAssignment = function (assignment) {
    if (!assignment) return false;
    if (Array.isArray(assignment.questions) && assignment.questions.length) return true;
    if (hv47IsMixed(assignment)) return true;
    if ((Array.isArray(assignment.mcqs) && assignment.mcqs.some(function (q) { return q && String(q.text || '').trim(); })) ||
        (Array.isArray(assignment.tfs) && assignment.tfs.some(function (q) { return q && String(q.text || '').trim(); })) ||
        (Array.isArray(assignment.shortAnswers) && assignment.shortAnswers.some(function (q) { return q && String(q.text || '').trim(); }))) return true;
    return typeof hv47OldIsQuiz === 'function' ? !!hv47OldIsQuiz(assignment) : false;
  };

  var hv47OldQuestionRefs = window.hvQuizQuestionRefs;
  window.hvQuizQuestionRefs = function (assignment) {
    if (!assignment) return [];
    var canonical = hv47BuildQuestionModel(assignment);
    if (canonical) return canonical;
    var base = typeof hv47OldQuestionRefs === 'function' ? hv47OldQuestionRefs(assignment) : [];
    if (!hv47IsMixed(assignment)) return base;
    // Compatibility for older MIXED/EXAM_3_PART records that predate the canonical `questions` array.
    var grouped = [], tfGroups = new Map();
    base.forEach(function (ref) {
      if (ref.kind !== 'tf') { grouped.push(ref); return; }
      var item = (assignment.tfs || [])[ref.index] || {};
      var key = Number.isInteger(item.parserSeq) ? 'seq:' + item.parserSeq : (item.parentText ? 'parent:' + item.parentText : 'single:' + ref.index);
      if (!tfGroups.has(key)) {
        var group = { kind: 'tfGroup', indices: [], label: item.parentText || ref.label, text: item.parentText || item.text || '', parserSeq: item.parserSeq };
        tfGroups.set(key, group); grouped.push(group);
      }
      tfGroups.get(key).indices.push(ref.index);
    });
    return grouped;
  };

  window.hvQuizInputName = function (kind, index) { return (kind==='mcq'?'mcq-':kind==='tf'?'tf-':kind==='essay'?'essay-':kind==='short'?'short-':String(kind)+'-')+index; };
  window.hvQuizIsAnswered = function (ref) {
    if(!ref)return false;var root=hv47RunnerAnswerRoot();
    if(ref.kind==='tfGroup')return Array.isArray(ref.indices)&&ref.indices.length>0&&ref.indices.every(function(index){return !!root.querySelector('input[name="tf-'+index+'"]:checked');});
    if(ref.kind==='essay'){var essay=root.querySelector('textarea[name="essay-'+ref.index+'"]');return !!(essay&&String(essay.value||'').trim());}
    if(ref.kind==='short')return !!hv47ShortValue(ref.index,root);
    if(ref.kind==='mcq')return !!root.querySelector('input[name="mcq-'+ref.index+'"]:checked');
    return false;
  };

  var hv47OldRenderQuestion = window.hvRenderQuizQuestion;
  function hv47SectionTitle(section){return section==='mcq'?'Phần I. Câu trắc nghiệm nhiều phương án lựa chọn':section==='tfGroup'?'Phần II. Câu trắc nghiệm đúng sai':section==='short'?'Phần III. Câu trắc nghiệm trả lời ngắn':section==='essay'?'Phần IV. Câu hỏi tự luận':'';}
  function hv47StripExamLabel(value){return String(value||'').replace(/^\s*(?:Câu|Bài)\s*\d+\s*[:.)\-–]*\s*/i,'');}
  function hv47OptionContent(option){return hv47StripExamLabel(typeof option==='string'?option:String(option&&(option.content||option.text||option.value)||'')).replace(/^\s*[A-Da-d]\s*[:.)\-–]\s*/, '');}
  function hv47ShortGridHTML(index){
    var cells=['','','',''];
    return '<div class="hv-student-short-grid hv-short-grid" data-hv-short-scope="student" data-hv-short-index="'+index+'" data-hv-short-cells="null">'+
      '<input type="hidden" data-hv-short-value="1" value="">'+
      '<div class="hv-student-short-cells">'+cells.map(function(_,col){return '<label class="hv-student-short-cell"><span>Ô '+(col+1)+'</span><input type="text" maxlength="1" inputmode="decimal" autocomplete="off" aria-label="Ký tự '+(col+1)+'" data-hv-short-cell="1" data-col="'+col+'" oninput="hv47ShortCellUpdate('+index+','+col+',this.value)"></label>';}).join('')+'</div><p class="hv-student-short-help">Nhập lần lượt từ ô 1 đến ô 4, từ trái sang phải.</p></div>';
  }
  window.hv47ShortCellUpdate=function(index,col,value){
    var root=hv47RunnerAnswerRoot().querySelector('.hv-short-grid[data-hv-short-scope="student"][data-hv-short-index="'+index+'"]');if(!root)return;
    var inputs=Array.from(root.querySelectorAll('[data-hv-short-cell]')),chars=inputs.map(function(input){return String(input.value||'').slice(-1);});
    chars[Number(col)]=String(value||'').slice(-1);var normalized=chars.join('').replace(/[^0-9,\-]/g,'').replace(/\./g,',').replace(/(?!^)-/g,'').slice(0,4);
    var quick=root.querySelector('[data-hv-short-value]');if(quick)quick.value=normalized;
    try{root.dataset.hvShortCells=JSON.stringify(chars.map(function(x){return x||' ';}));}catch(_){}
    if(typeof window.hvQuizUpdateSheet==='function')window.hvQuizUpdateSheet();
  };
  var hv47OldShortAnswerValue=window.hvShortAnswerValue;
  function hv47ShortValue(index,rootOverride){
    if(!rootOverride&&typeof hv47OldShortAnswerValue==='function'&&hv47OldShortAnswerValue!==hv47ShortValue){try{return hv47OldShortAnswerValue(index)||'';}catch(_){}}
    var scope=rootOverride||hv47RunnerAnswerRoot(),root=scope.querySelector('.hv-short-grid[data-hv-short-scope="student"][data-hv-short-index="'+index+'"]');
    var quick=root&&root.querySelector('[data-hv-short-value]');if(quick&&quick.value)return String(quick.value).replace(/\./g,',');
    return root?Array.from(root.querySelectorAll('[data-hv-short-cell]')).map(function(x){return x.value||'';}).join('').replace(/\./g,','):'';
  }
  if(typeof window.hvShortAnswerValue!=='function')window.hvShortAnswerValue=hv47ShortValue;
  window.hvRenderQuizQuestion = function (ref, displayIndex) {
    var assignment=hv47GetAssignments().find(function(x){return String(x.id)===String(window.hvQuizCurrentAssignmentId);});if(!assignment||!ref)return '';
    var number=Number(displayIndex)+1,q=ref.question||{},points=Number(q.points)||1,context=String(q.shared_context||q.sharedContext||q.group_context||'').trim();
    var top='<div class="hv-runner-card-head"><span class="hv-runner-card-number">Câu '+number+(ref.kind==='tfGroup'?' · Đúng/Sai':ref.kind==='short'?' · Trả lời ngắn':ref.kind==='essay'?' · Tự luận':'')+'</span><span class="hv-runner-points">'+points+' điểm</span><button type="button" class="hv-runner-flag-btn" data-hv-flag-index="'+displayIndex+'" onclick="hvQuizToggleFlag('+displayIndex+')" aria-pressed="false">⚑ Đánh dấu xem lại</button></div>';
    if(ref.kind==='mcq'){
      var mcq=(assignment.mcqs||[])[ref.index]||{},name='mcq-'+ref.index,options=(mcq.options||[]).map(function(option,originalIndex){return {text:hv47OptionContent(option),originalIndex:originalIndex,originalKey:String(option&&option.originalKey||String.fromCharCode(65+originalIndex))};});
      var optionConfig=assignment.examConfig||assignment.exam_config||{};
      if(optionConfig.shuffle_options||optionConfig.shuffleOptions)options=hv47SeededShuffle(options,(window.hvExamAttemptSeed||String(assignment.id))+':options:'+ref.index);
      return '<article id="hvQuizQuestion-'+displayIndex+'" class="hv-quiz-question-card" data-hv-runner-kind="mcq">'+top+(context?'<div class="hv-runner-context">'+hv47Rich(context,assignment)+'</div>':'')+'<div class="hv-runner-question-text">'+hv47Rich(hv47StripExamLabel(mcq.text||ref.text||''),assignment)+'</div>'+hv47TableHTML(q.tables,assignment)+'<div class="hv-runner-options">'+options.map(function(option,i){return '<label class="hv-runner-option" data-display-key="'+String.fromCharCode(65+i)+'" data-original-key="'+hv47Escape(option.originalKey)+'"><input type="'+(mcq.multipleCorrect?'checkbox':'radio')+'" name="'+name+'" value="'+option.originalIndex+'" onchange="hvQuizUpdateSheet()"><span class="hv-runner-option-letter">'+String.fromCharCode(65+i)+'.</span><span class="hv-runner-option-text">'+hv47Rich(option.text,assignment)+'</span><i class="fa-solid fa-check hv-runner-option-check"></i></label>';}).join('')+'</div></article>';
    }
    if(ref.kind==='tfGroup'){
      var indices=Array.isArray(ref.indices)?ref.indices:[],first=indices.length?(assignment.tfs||[])[indices[0]]:null,stem=String(q.text||q.stem||first&&first.parentText||ref.text||'');
      var statements=indices.map(function(index,si){var item=(assignment.tfs||[])[index]||{},label=String(item.statementLabel||String.fromCharCode(97+si)).replace(/[.)]$/,'');return '<div class="hv-runner-tf-row"><div class="hv-runner-tf-statement"><b>'+hv47Escape(label)+')</b><span>'+hv47Rich(item.text||item.content||'',assignment)+'</span></div><div class="hv-runner-tf-choice"><label><input type="radio" name="tf-'+index+'" value="true" onchange="hvQuizUpdateSheet()"><span>Đúng</span></label><label><input type="radio" name="tf-'+index+'" value="false" onchange="hvQuizUpdateSheet()"><span>Sai</span></label></div></div>';}).join('');
      return '<article id="hvQuizQuestion-'+displayIndex+'" class="hv-quiz-question-card hv-runner-tf-card" data-hv-runner-kind="tfGroup">'+top+(context?'<div class="hv-runner-context">'+hv47Rich(context,assignment)+'</div>':'')+'<div class="hv-runner-question-text">'+hv47Rich(hv47StripExamLabel(stem),assignment)+'</div>'+hv47TableHTML(q.tables,assignment)+'<div class="hv-runner-tf-list">'+statements+'</div></article>';
    }
    if(ref.kind==='short'){
      var shortQ=(assignment.shortAnswers||[])[ref.index]||{};
      return '<article id="hvQuizQuestion-'+displayIndex+'" class="hv-quiz-question-card hv-runner-short-card" data-hv-runner-kind="short">'+top+(context?'<div class="hv-runner-context">'+hv47Rich(context,assignment)+'</div>':'')+'<div class="hv-runner-question-text">'+hv47Rich(hv47StripExamLabel(shortQ.text||ref.text||''),assignment)+'</div>'+hv47TableHTML(q.tables||shortQ.tables,assignment)+hv47ShortGridHTML(ref.index)+'</article>';
    }
    if(ref.kind==='essay'){
      return '<article id="hvQuizQuestion-'+displayIndex+'" class="hv-quiz-question-card hv-runner-essay-card" data-hv-runner-kind="essay">'+top+(context?'<div class="hv-runner-context">'+hv47Rich(context,assignment)+'</div>':'')+'<div class="hv-runner-question-text">'+hv47Rich(hv47StripExamLabel(ref.text||q.text||q.stem||''),assignment)+'</div>'+hv47TableHTML(q.tables,assignment)+'<textarea name="essay-'+ref.index+'" data-hv-essay-index="'+ref.index+'" rows="5" class="hv-runner-essay-input" placeholder="Nhập câu trả lời của em…" oninput="hvQuizUpdateSheet()"></textarea></article>';
    }
    return typeof hv47OldRenderQuestion==='function'?hv47OldRenderQuestion(ref,displayIndex):'';
  };


  // Persist every student-runner answer through the existing submission path; no teacher parser or split logic is changed.
  var hv47OldSubmit = window.handleStudentSubmitHomework;
  if (typeof hv47OldSubmit === 'function') {
    window.handleStudentSubmitHomework = async function (event) {
      var assignment=hv47GetAssignments().find(function(x){return String(x.id)===String(hv47CurrentAssignmentId()||'');});
      var runnerAnswers={},essayLines=[],runnerRoot=hv47RunnerAnswerRoot();
      if(assignment){
        (assignment.mcqs||[]).forEach(function(q,i){var all=Array.from(runnerRoot.querySelectorAll('input[name="mcq-'+i+'"]')),order=hv47UniqueOptionIndices(all),nodes=all.filter(function(n){return n.checked;});runnerAnswers[i]=q&&q.multipleCorrect?hv47UniqueOptionIndices(nodes):(nodes.length?Number(nodes[0].value):null);runnerAnswers.__optionOrder=runnerAnswers.__optionOrder||{};runnerAnswers.__optionOrder[i]=order;runnerAnswers.__displayKeyToOriginalKey=runnerAnswers.__displayKeyToOriginalKey||{};runnerAnswers.__displayKeyToOriginalKey[i]=Array.from(runnerRoot.querySelectorAll('label.hv-runner-option')).filter(function(label){return label.querySelector('input[name="mcq-'+i+'"]');}).map(function(label){return {displayKey:label.getAttribute('data-display-key'),originalKey:label.getAttribute('data-original-key')};});});
        (assignment.tfs||[]).forEach(function(q,i){var selected=runnerRoot.querySelector('input[name="tf-'+i+'"]:checked');runnerAnswers['tf_'+i]=selected?(selected.value==='true'):null;});
        (assignment.shortAnswers||[]).forEach(function(q,i){runnerAnswers['short_'+i]=hv47ShortValue(i)||null;});
        ((assignment.__hvRunnerQuestionRefs)||[]).forEach(function(ref){if(ref.kind!=='essay')return;var field=runnerRoot.querySelector('textarea[name="essay-'+ref.index+'"]');var answer=field?String(field.value||'').trim():'';runnerAnswers['essay_'+ref.index]=answer||null;if(answer)essayLines.push(ref.label+':\n'+answer);});
      }
      var orderRefs=Array.isArray(window.hvQuizCurrentQuestionRefs)?window.hvQuizCurrentQuestionRefs:[];
      runnerAnswers.__attemptSeed=String(window.hvExamAttemptSeed||hv47RunnerSeed||'');
      runnerAnswers.__attemptNo=Number(window.__hvExamAttemptNo)||1;
      runnerAnswers.__questionOrder=orderRefs.map(function(ref){return {kind:ref.kind,index:ref.kind==='tfGroup'?(Array.isArray(ref.indices)&&ref.indices.length?Number(ref.indices[0]):Number(ref.index)||0):Number(ref.index)||0,questionId:String(ref.question&&ref.question.id||ref.question&&ref.question.parserCardKey||'')};});
      var essayText=essayLines.join('\n\n'),db=hv47GetSupabaseDB(),originalRow=db&&db.row&&db.row.submissions,originalRpc=db&&db.client&&db.client.rpc,originalQueue=window.hvEnqueueExamSubmission;
      var body=document.getElementById('submitContentNormal'),oldBody=body?body.value:'';
      if(body&&essayText)body.value=essayText;
      var oldForce=window.__hvForceSubmit;window.__hvForceSubmit=true;
      try{
        if(originalRow)db.row.submissions=function(submission){
          var actor=null,lexicalClassId=null;
          try{actor=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||null;}catch(_){actor=window.currentUser||null;}
          try{lexicalClassId=(typeof currentClassIdForUser!=='undefined'&&currentClassIdForUser)||null;}catch(_){}
          var studentId=(submission&&(submission.studentId||submission.student_id))||(actor&&(actor.studentId||actor.student_id))||null;
          var classId=(submission&&(submission.classId||submission.class_id))||lexicalClassId||window.currentClassIdForUser||(actor&&(actor.classId||actor.class_id))||null;
          var nextSubmission=Object.assign({},submission,{
            studentId:studentId,
            classId:classId,
            content:[String(submission.content||'').trim(),essayText].filter(Boolean).join('\n\n'),
            mcqAnswers:Object.assign({},submission.mcqAnswers||{},runnerAnswers)
          });
          var mapped=originalRow.call(this,nextSubmission);
          // Defend the database payload even if a legacy row mapper emits only camelCase fields.
          if(mapped&&typeof mapped==='object'){
            if(!mapped.student_id&&studentId)mapped.student_id=studentId;
            if(!mapped.class_id&&classId)mapped.class_id=classId;
          }
          return mapped;
        };
        if(originalRpc)db.client.rpc=function(name,args){if((name==='hv_student_submit'||name==='hv_grade_and_submit')&&args&&args.p_payload){args.p_payload.mcqAnswers=Object.assign({},args.p_payload.mcqAnswers||{},runnerAnswers);args.p_payload.content=[String(args.p_payload.content||'').trim(),essayText].filter(Boolean).join('\n\n');args.p_payload.antiCheat={events:hv47AuditEvents.slice(-120),tabViolations:hv47AuditEvents.filter(function(x){return x.event==='tab-hidden';}).length,fullscreenExits:hv47AuditEvents.filter(function(x){return x.event==='fullscreen-exit';}).length,durationMs:Math.max(0,Date.now()-hv47RunnerStartedAt),startedAt:hv47RunnerStartedAt?new Date(hv47RunnerStartedAt).toISOString():null,endedAt:new Date().toISOString(),seed:hv47RunnerSeed,attemptNo:Number(window.__hvExamAttemptNo)||1};}return originalRpc.apply(this,arguments);};
        if(typeof originalQueue==='function')window.hvEnqueueExamSubmission=function(payload,metadata){var nextPayload=Object.assign({},payload||{});nextPayload.mcqAnswers=Object.assign({},nextPayload.mcqAnswers||{},runnerAnswers);nextPayload.content=[String(nextPayload.content||'').trim(),essayText].filter(Boolean).join('\n\n');nextPayload.antiCheat={events:hv47AuditEvents.slice(-120),tabViolations:hv47AuditEvents.filter(function(x){return x.event==='tab-hidden';}).length,fullscreenExits:hv47AuditEvents.filter(function(x){return x.event==='fullscreen-exit';}).length,durationMs:Math.max(0,Date.now()-hv47RunnerStartedAt),startedAt:hv47RunnerStartedAt?new Date(hv47RunnerStartedAt).toISOString():null,endedAt:new Date().toISOString(),seed:hv47RunnerSeed,attemptNo:Number(window.__hvExamAttemptNo)||1};return originalQueue.call(this,nextPayload,metadata);};
        var result=await hv47OldSubmit.call(this,event);
        if(assignment){hv47AuditEvent('attempt-ended');hv47StopAuditHeartbeat();}
        if(assignment){var learnerSubmissions=hv47GetSubmissions(),latest=learnerSubmissions.find(function(item){return String(item.assignmentId||'')===String(assignment.id)&&((String(item.studentId||'')===String((window.currentUser||{}).studentId||''))||item.studentName===(window.currentUser||{}).name);});if(latest){latest.mcqAnswers=Object.assign({},latest.mcqAnswers||{},runnerAnswers);if(essayText)latest.content=[String(latest.content||'').trim(),essayText].filter(Boolean).join('\n\n');window.saveLocalData&&window.saveLocalData();}}
        return result;
      }finally{
        if(originalRow)db.row.submissions=originalRow;if(originalRpc)db.client.rpc=originalRpc;if(typeof originalQueue==='function')window.hvEnqueueExamSubmission=originalQueue;
        if(body&&hv47CurrentAssignmentId())body.value=oldBody;
        window.__hvForceSubmit=oldForce;
      }
    };
  }


  // Handle the duplicate Auth account case: sign in, then let the existing secure RPC
  // link auth.uid()/email to the exact roster row matched by class code + full name.
  function hv47LockBtn(btn, locked, label) {
    if (!btn) return;
    if (locked) {
      if (!btn.dataset.hvOrigHtml) btn.dataset.hvOrigHtml = btn.innerHTML;
      btn.disabled = true;
      btn.style.opacity = '0.72';
      btn.style.pointerEvents = 'none';
      if (label) btn.innerHTML = '<span>' + label + '</span><i class="fa-solid fa-circle-notch fa-spin"></i>';
    } else {
      btn.disabled = false;
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
      if (btn.dataset.hvOrigHtml) { btn.innerHTML = btn.dataset.hvOrigHtml; delete btn.dataset.hvOrigHtml; }
    }
  }
  function hv47RetryCall(fn, opts) {
    if (typeof window.hvWithRetryBackoff === 'function') return window.hvWithRetryBackoff(fn, opts);
    return Promise.resolve().then(fn);
  }
  function hv47FriendlyAuthErr(err, fallback) {
    var msg = String(err && (err.message || err.details || err.hint) || err || '');
    if (/invalid login credentials/i.test(msg)) return 'Tên này đã có tài khoản trong lớp. Nếu trùng tên bạn khác, hãy thêm chữ lót/ký hiệu phân biệt (vd: Minh Anh A) hoặc nhập đúng mật khẩu cũ.';
    if (/password.*6|at least 6|weak_password/i.test(msg)) return 'Mật khẩu phải có ít nhất 6 ký tự.';
    if (/mã lớp|class_code|class code|không tìm thấy lớp/i.test(msg)) return msg;
    if (/timeout|quá thời gian|failed to fetch|network|429|502|503|504/i.test(msg)) return 'Mạng hoặc máy chủ đang bận. Vui lòng thử lại sau vài giây (' + msg + ').';
    return msg || fallback || 'Không thể xử lý yêu cầu.';
  }

  var hv47OldRegister = window.handleRegister;
  window.handleRegister = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    if (window.__hvRegisterRole !== 'student') {
      if (typeof hv47OldRegister === 'function') return hv47OldRegister.apply(this, arguments);
      return;
    }
    var name = String(document.getElementById('regStudentName') && document.getElementById('regStudentName').value || '').trim().replace(/\s+/g, ' ');
    var password = String(document.getElementById('regStudentPassword') && document.getElementById('regStudentPassword').value || '');
    var classCode = String(document.getElementById('regStudentClassCode') && document.getElementById('regStudentClassCode').value || '').trim().toUpperCase().replace(/\s+/g, '');
    if (name.length < 2 || name.length > 80) { window.showToast && window.showToast('Vui lòng nhập họ và tên hợp lệ (từ 2 đến 80 ký tự).', 'error'); return; }
    if (password.length < 6) { window.showToast && window.showToast('Mật khẩu phải có tối thiểu 6 ký tự.', 'error'); return; }
    if (!classCode) { window.showToast && window.showToast('Vui lòng nhập mã lớp do giáo viên cung cấp.', 'error'); return; }
    var nameSlug = typeof window.hvSlugifyStudentToken === 'function' ? window.hvSlugifyStudentToken(name) : name;
    var classSlug = typeof window.hvSlugifyStudentToken === 'function' ? window.hvSlugifyStudentToken(classCode) : classCode;
    if (!nameSlug || !classSlug) { window.showToast && window.showToast('Họ tên hoặc mã lớp không hợp lệ (cần chứa chữ cái hoặc số).', 'error'); return; }
    var email = typeof window.hvResolveStudentAuthEmail === 'function' ? window.hvResolveStudentAuthEmail(name, classCode) : '';
    if (!email) { window.showToast && window.showToast('Không tạo được định danh tài khoản từ họ tên và mã lớp.', 'error'); return; }
    var db = hv47GetSupabaseDB();
    if (db && (!db.client || !db.online) && typeof db.init === 'function' && (typeof navigator === 'undefined' || navigator.onLine !== false)) { try { db.init(); } catch (_) {} }
    if (!db || !db.online || !db.client) { window.showToast && window.showToast('Cần kết nối Internet/Supabase để tạo tài khoản học sinh.', 'error'); return; }

    var btn = document.getElementById('regStudentSubmitBtn') || document.querySelector('#registerStudentPanel button[type="submit"]');
    if (btn && btn.disabled) return;
    hv47LockBtn(btn, true, 'Đang tạo tài khoản...');
    window.hvAuthOverlay && window.hvAuthOverlay.loading('Đang tạo tài khoản...', 'Đang kết nối lớp học');
    var duplicateAccount = false;
    var retryOpts = function (phase) {
      return {
        timeoutMs: 10000, maxRetries: 3, delays: [350, 900, 1800],
        onRetry: function (attempt, max) {
          var txt = 'Lớp đang đông, tự thử lại lần ' + attempt + '/' + max + '...';
          hv47LockBtn(btn, true, txt);
          window.hvAuthOverlay && window.hvAuthOverlay.loading(phase || 'Đang xử lý...', txt);
        }
      };
    };

    try {
      var signup = await hv47RetryCall(function () {
        return db.client.auth.signUp({ email: email, password: password, options: { data: { full_name: name, school: 'THCS & THPT Vĩnh Hòa' } } });
      }, retryOpts('Đang tạo tài khoản...'));
      var signupError = signup && signup.error;
      var identities = signup && signup.data && signup.data.user && signup.data.user.identities;
      if (!signupError && Array.isArray(identities) && identities.length === 0) signupError = { message: 'User already registered' };
      if (signupError) {
        var message = String(signupError.message || signupError);
        if (!/already registered|user already exists|already exists|duplicate user|email.*already/i.test(message)) throw signupError;
        duplicateAccount = true;
      }

      var signupData = signup && signup.data || {};
      var session = !duplicateAccount && signupData.session && signupData.user && signupData.user.id ? signupData.session : null;
      var user = session ? signupData.user : null;

      // Luôn đảm bảo có session hợp lệ trước khi gọi RPC claim_student_account để tránh lỗi RLS
      if (!session) {
        hv47LockBtn(btn, true, duplicateAccount ? 'Đang xác minh tài khoản...' : 'Đang kích hoạt phiên...');
        window.hvAuthOverlay && window.hvAuthOverlay.loading(duplicateAccount ? 'Đang xác minh tài khoản...' : 'Đang kích hoạt phiên...');
        var signed = await hv47RetryCall(function () {
          return db.client.auth.signInWithPassword({ email: email, password: password });
        }, retryOpts('Đang kích hoạt phiên...'));
        if (signed && signed.error) {
          if (/invalid login credentials/i.test(String(signed.error.message || ''))) {
            throw new Error('Tên này đã có tài khoản trong lớp. Nếu trùng tên bạn khác, hãy thêm chữ lót/ký hiệu phân biệt (vd: Minh Anh A) hoặc nhập đúng mật khẩu cũ.');
          }
          throw signed.error;
        }
        session = signed && signed.data && signed.data.session;
        user = signed && signed.data && signed.data.user;
      }
      if (!user || !user.id) throw new Error('Supabase Auth chưa trả về phiên đăng nhập hợp lệ.');

      hv47LockBtn(btn, true, 'Đang ghép vào lớp...');
      window.hvAuthOverlay && window.hvAuthOverlay.loading('Đang ghép vào danh sách lớp...');
      var joined = await hv47RetryCall(function () {
        return db.client.rpc('claim_student_account', {
          p_full_name: name, p_class_code: classCode, p_email: String(user.email || email).trim().toLowerCase()
        });
      }, retryOpts('Đang ghép vào danh sách lớp...'));
      if (joined && joined.error) throw joined.error;
      var row = joined && joined.data || {};
      if (!row.ok || !row.student_id || !row.class_id) {
        throw new Error(row.message || 'Không ghép được hồ sơ lớp. Hãy kiểm tra lại Họ và tên đúng danh sách và Mã lớp.');
      }

      var profileCheck = await hv47RetryCall(function () {
        return db.client.from('profiles').select('id,role,email,student_id,class_id,full_name').eq('id', user.id).maybeSingle();
      }, retryOpts('Đang xác nhận hồ sơ...'));
      if (profileCheck && profileCheck.error) throw profileCheck.error;
      if (!profileCheck.data || String(profileCheck.data.role).toLowerCase() !== 'student'
          || String(profileCheck.data.student_id) !== String(row.student_id)
          || String(profileCheck.data.class_id) !== String(row.class_id)) {
        throw new Error('Hồ sơ trên Supabase chưa xác nhận đúng liên kết học sinh.');
      }

      var nextStudentUser = { name: row.student_name || name, email: user.email || email, role: 'student', classId: row.class_id, studentId: row.student_id, authId: user.id, teacherCode: '', teachers: Array.isArray(row.teachers) ? row.teachers : [] };
      try { currentUser = nextStudentUser; } catch (_) {} window.currentUser = nextStudentUser;
      try { currentClassIdForUser = row.class_id; } catch (_) {} window.currentClassIdForUser = row.class_id;
      db.authUser = user;
      try { window.safeSetItem && window.safeSetItem('hv_session_token', ''); } catch (_) {}
      try { window.safeSessionSet && window.safeSessionSet('hv_current_user', JSON.stringify(window.currentUser)); } catch (_) {}
      await db.syncFromCloud();
      try { db.startRealtime(); } catch (rtError) { console.warn('[PhysicsHub] Realtime start after student linking failed', rtError); }
      window.hideAuth && window.hideAuth();
      var doneTitle = duplicateAccount ? 'Đăng nhập thành công' : 'Đăng ký thành công';
      var doneSub = 'Chào ' + window.currentUser.name + '!';
      if (window.hvAuthOverlay && typeof window.hvAuthOverlay.success === 'function') {
        window.hvAuthOverlay.success(doneTitle, doneSub, function () {
          window.showApp && window.showApp(); window.setupNavigationByRole && window.setupNavigationByRole(); window.updateUserUI && window.updateUserUI();
          try { window.hvRefreshStudentAssignmentsFromCloud && window.hvRefreshStudentAssignmentsFromCloud(true); } catch (_) {}
        });
      } else {
        window.showApp && window.showApp(); window.setupNavigationByRole && window.setupNavigationByRole(); window.updateUserUI && window.updateUserUI();
        try { window.hvRefreshStudentAssignmentsFromCloud && window.hvRefreshStudentAssignmentsFromCloud(true); } catch (_) {}
        window.showToast && window.showToast(doneTitle + ' · ' + doneSub, 'success');
      }
    } catch (error) {
      console.error('[PhysicsHub] Student signup/login/roster linking failed', error);
      window.hvAuthOverlay && window.hvAuthOverlay.hide();
      try { await db.client.auth.signOut({ scope: 'local' }); } catch (_) {}
      window.showToast && window.showToast(hv47FriendlyAuthErr(error, 'Chưa thể tạo tài khoản học sinh.'), 'error');
    } finally {
      hv47LockBtn(btn, false);
    }
  };

  // The legacy roster screen reads `student_accounts`, but current Auth linking is stored
  // in `profiles`. Use the existing permission-checked RPC as the source of truth.
  function hv47CurrentRosterClassId() {
    var select = document.getElementById('cmClassSelect');
    return String((select && select.value) || window.cmClassId || '').trim();
  }
  async function hv47RefreshRosterStatus(classId) {
    var db = hv47GetSupabaseDB(), host = document.getElementById('cmStudentsView');
    if (!db || !db.client || !classId || !host) return;
    try {
      var result = await db.client.rpc('hv_teacher_class_roster', { p_class_id: String(classId) });
      if (result.error) throw result.error;
      var rows = Array.isArray(result.data) ? result.data : [];
      var map = new Map(rows.map(function (row) { return [String(row.id), !!row.has_account]; }));
      host.querySelectorAll('tbody tr').forEach(function (tr) {
        var cells = tr.querySelectorAll('td'); if (cells.length < 4) return;
        var studentId = String(cells[0].textContent || '').trim();
        if (!map.has(studentId)) return;
        var active = map.get(studentId);
        var status = tr.querySelector('[id^="hv-roster-status-"]') || (cells.length >= 6 ? cells[3] : null);
        var emailCell = tr.querySelector('[id^="hv-roster-auth-"]') || cells[2];
        if (status) {
          status.className = 'p-2 text-center';
          status.innerHTML = '<span class="inline-flex px-2 py-1 rounded-full text-[9px] font-bold ' + (active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700') + '">' + (active ? 'Đã kích hoạt' : 'Chưa có tài khoản') + '</span>';
        }
        if (emailCell && active && (!String(emailCell.textContent || '').trim() || /Đang kiểm tra|—/.test(String(emailCell.textContent || '')))) {
          var sName = String(cells[1] ? cells[1].textContent : '').trim();
          emailCell.innerHTML = '<div class="hv-roster-account"><span class="is-linked">TK: ' + (sName || 'Học sinh') + '</span><small>MK: đã thiết lập (ẩn)</small></div>';
        }
      });
    } catch (error) {
      console.warn('[PhysicsHub] Could not refresh Auth-backed roster status', { classId: classId, error: error });
    }
  }
  var hv47OldRenderCmStudents = window.renderCmStudents;
  if (typeof hv47OldRenderCmStudents === 'function') {
    window.renderCmStudents = function () {
      var result = hv47OldRenderCmStudents.apply(this, arguments);
      var classId = hv47CurrentRosterClassId();
      if (classId) setTimeout(function () { hv47RefreshRosterStatus(classId); }, 0);
      return result;
    };
  }
  // Realtime is the fast path; this small authenticated RPC refresh is the
  // recovery path when a device sleeps or misses the account-linked broadcast.
  setInterval(function () {
    var host = document.getElementById('cmStudentsView');
    if (!host || !window.isTeacherRole || !window.isTeacherRole() || document.hidden) return;
    var classId = hv47CurrentRosterClassId();
    if (classId) hv47RefreshRosterStatus(classId);
  }, 12000);

  // Student password login must also claim the Auth identity in the cloud.
  // The teacher/admin branch stays delegated to the existing authentication handler.
  var hv47OldHandleLogin = window.handleLogin;
  window.handleLogin = async function (event) {
    if (window.__hvLoginRole !== 'student') {
      if (typeof hv47OldHandleLogin === 'function') return hv47OldHandleLogin.apply(this, arguments);
      return;
    }
    if (event && event.preventDefault) event.preventDefault();
    var rawAccount = String(document.getElementById('loginEmail') && document.getElementById('loginEmail').value || '').trim().replace(/\s+/g, ' ');
    var password = String(document.getElementById('loginPassword') && document.getElementById('loginPassword').value || '');
    var classCode = String(document.getElementById('loginRoleCode') && document.getElementById('loginRoleCode').value || window.__hvPendingLoginCode || window.__hvPortalLoginCode || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!rawAccount || !password) { window.showToast && window.showToast('Vui lòng nhập họ tên và mật khẩu học sinh.', 'error'); return; }
    if (password.length < 6) { window.showToast && window.showToast('Mật khẩu tối thiểu 6 ký tự.', 'error'); return; }
    var db = hv47GetSupabaseDB();
    if (db && (!db.client || !db.online) && typeof db.init === 'function' && (typeof navigator === 'undefined' || navigator.onLine !== false)) { try { db.init(); } catch (_) {} }
    if (!db || !db.client || !db.online) { window.showToast && window.showToast('Cần kết nối Internet/Supabase để đăng nhập học sinh.', 'error'); return; }

    var btn = document.getElementById('loginSubmitBtn') || document.querySelector('#loginRoleCodeStage button[type="submit"]');
    if (btn && btn.disabled) return;
    hv47LockBtn(btn, true, 'Đang đăng nhập...');
    window.hvAuthOverlay && window.hvAuthOverlay.loading('Đang đăng nhập...');
    var retryOpts = {
      timeoutMs: 10000, maxRetries: 3, delays: [350, 900, 1800],
      onRetry: function (attempt, max) {
        var txt = 'Lớp đang đông, tự thử lại lần ' + attempt + '/' + max + '...';
        hv47LockBtn(btn, true, txt);
        window.hvAuthOverlay && window.hvAuthOverlay.loading('Đang đăng nhập...', txt);
      }
    };

    try {
      var isExplicitEmail = rawAccount.indexOf('@') >= 0;
      var email = typeof window.hvResolveStudentAuthEmail === 'function' ? window.hvResolveStudentAuthEmail(rawAccount, classCode) : (isExplicitEmail ? rawAccount.toLowerCase() : '');
      var signed = null;

      // 1 bước duy nhất khi có Họ tên + Mã lớp
      if (email) {
        signed = await hv47RetryCall(function () {
          return db.client.auth.signInWithPassword({ email: email, password: password });
        }, retryOpts);
      }

      // Chỉ fallback sang RPC hv_student_resolve_login_email khi không có mã lớp hoặc tài khoản cũ không khớp định dạng mới
      if ((!email || (signed && signed.error && /invalid login credentials/i.test(String(signed.error.message || '')))) && !isExplicitEmail) {
        var nameResolution = await hv47RetryCall(function () {
          return db.client.rpc('hv_student_resolve_login_email', { p_full_name: rawAccount });
        }, retryOpts);
        if (!nameResolution.error && nameResolution.data && nameResolution.data.ok && nameResolution.data.email) {
          var legacyEmail = String(nameResolution.data.email).trim().toLowerCase();
          if (legacyEmail && legacyEmail !== email) {
            email = legacyEmail;
            signed = await hv47RetryCall(function () {
              return db.client.auth.signInWithPassword({ email: email, password: password });
            }, retryOpts);
          }
        } else if (!email) {
          var reason = nameResolution && nameResolution.data && nameResolution.data.reason;
          throw new Error(reason === 'ambiguous' ? 'Có nhiều học sinh trùng họ tên. Hãy nhập mã lớp để đăng nhập chính xác.' : 'Không tìm thấy tài khoản theo họ tên. Hãy nhập mã lớp hoặc bấm “Đăng ký” nếu vào lần đầu.');
        }
      }

      if (!signed || signed.error) {
        if (signed && signed.error && /invalid login credentials/i.test(String(signed.error.message || ''))) {
          throw new Error('Sai họ tên, mã lớp hoặc mật khẩu. Nếu em vào lần đầu, hãy chọn tab “Đăng ký”.');
        }
        throw (signed && signed.error) || new Error('Đăng nhập thất bại.');
      }

      var user = signed.data && signed.data.user;
      if (!user || !user.id || !user.email) throw new Error('Supabase Auth không trả về user hợp lệ.');
      var profileBefore = await hv47RetryCall(function () {
        return db.client.from('profiles').select('id,role,full_name,class_id,student_id,email').eq('id', user.id).maybeSingle();
      }, retryOpts);
      if (profileBefore.error) throw profileBefore.error;
      if (!profileBefore.data || String(profileBefore.data.role || '').toLowerCase() !== 'student') {
        throw new Error('Tài khoản này chưa có hồ sơ vai trò học sinh.');
      }
      var fullName = String(profileBefore.data.full_name || (user.user_metadata && user.user_metadata.full_name) || rawAccount).trim();
      var row = null;
      if (profileBefore.data.class_id && profileBefore.data.student_id) {
        row = { ok: true, class_id: profileBefore.data.class_id, student_id: profileBefore.data.student_id, student_name: fullName, teachers: [] };
      } else {
        if (!classCode) throw new Error('Tài khoản chưa liên kết lớp. Hãy nhập mã lớp do giáo viên cung cấp rồi đăng nhập lại.');
        var claimed = await hv47RetryCall(function () {
          return db.client.rpc('claim_student_account', { p_full_name: fullName, p_class_code: classCode, p_email: String(user.email).trim().toLowerCase() });
        }, retryOpts);
        if (claimed.error) throw claimed.error;
        row = claimed.data || {};
        if (!row.ok || !row.student_id || !row.class_id) throw new Error(row.message || 'Không liên kết được với danh sách lớp. Kiểm tra họ tên và mã lớp.');
      }

      var nextStudentUser = { name: row.student_name || fullName, email: user.email, role: 'student', classId: row.class_id, studentId: row.student_id, authId: user.id, teacherCode: '', teachers: Array.isArray(row.teachers) ? row.teachers : [] };
      try { currentUser = nextStudentUser; } catch (_) {} window.currentUser = nextStudentUser;
      try { currentClassIdForUser = row.class_id; } catch (_) {} window.currentClassIdForUser = row.class_id;
      db.authUser = user;
      try { window.safeSetItem && window.safeSetItem('hv_session_token', ''); } catch (_) {}
      try { window.safeSessionSet && window.safeSessionSet('hv_current_user', JSON.stringify(window.currentUser)); } catch (_) {}
      try { await db.syncFromCloud(); } catch (syncError) { console.warn('[PhysicsHub] Post-login cloud sync incomplete', syncError); }
      try { db.startRealtime(); } catch (rtError) { console.warn('[PhysicsHub] Student Realtime start failed', rtError); }
      window.hideAuth && window.hideAuth();
      var finishLogin = function () {
        window.showApp && window.showApp(); window.setupNavigationByRole && window.setupNavigationByRole(); window.updateUserUI && window.updateUserUI();
        try { if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') window.hvRefreshStudentAssignmentsFromCloud(true); } catch (_) {}
        try { if (typeof window.hvFlushExamSubmissionQueue === 'function') window.hvFlushExamSubmissionQueue(); } catch (_) {}
        setTimeout(function () { window.hvOpenDeepLinkedExam && window.hvOpenDeepLinkedExam(); }, 700);
      };
      if (window.hvAuthOverlay && typeof window.hvAuthOverlay.success === 'function') {
        window.hvAuthOverlay.success('Đăng nhập thành công', 'Chào ' + window.currentUser.name + '!', finishLogin);
      } else {
        finishLogin();
        window.showToast && window.showToast('Chào ' + window.currentUser.name + '!', 'success');
      }
    } catch (error) {
      console.error('[PhysicsHub] Student Auth login/claim failed', error);
      window.hvAuthOverlay && window.hvAuthOverlay.hide();
      try { await db.client.auth.signOut({ scope: 'local' }); } catch (_) {}
      window.showToast && window.showToast(hv47FriendlyAuthErr(error, 'Đăng nhập thất bại.'), 'error');
    } finally {
      hv47LockBtn(btn, false);
    }
  };

  // ---------------------------------------------------------------------------
  // Student Exam Runner 6.2.5.21 — independent presentation layer. The teacher
  // parser/question-splitting code in page 12 remains untouched.
  // ---------------------------------------------------------------------------
  var hv47RunnerRefs=[],hv47RunnerAssignment=null,hv47RunnerTimer=null,hv47RunnerEndAt=0,hv47RunnerSubmitting=false,hv47RunnerGeneration=0;

  // Offline-first answer drafts are isolated from the app's existing hv-cache database.
  // Only learner-entered values and attempt timing are stored; never an answer key.
  var hv47DraftDbPromise=null,hv47DraftTimer=null,hv47RunnerStartedAt=0,hv47RunnerDurationMs=0,hv47RunnerLastNow=0,hv47RunnerSeed='',hv47RunnerSubmissionId='';
  var hv47AuditEvents=[],hv47HiddenAt=0,hv47HeartbeatTimer=null,hv47FullscreenWasActive=false,hv47FullscreenExitedAt=0,hv47AutoViolationSubmit=false;
  function hv47AuditEvent(type,extra){
    if(!hv47RunnerAssignment)return Promise.resolve(false);
    var payload=Object.assign({clientAt:new Date().toISOString()},extra||{}),event={event:type,at:new Date().toISOString(),durationSeconds:Number(payload.durationSeconds)||0};
    if(type!=='heartbeat'){hv47AuditEvents.push(event);if(hv47AuditEvents.length>120)hv47AuditEvents=hv47AuditEvents.slice(-120);}
    var db=hv47GetSupabaseDB(),task=db&&db.client&&db.client.rpc?db.client.rpc('hv_student_record_exam_live_event',{p_assignment_id:String(hv47RunnerAssignment.id),p_event_type:type,p_payload:payload,p_token:null}):Promise.resolve(null);
    Promise.resolve(task).then(function(r){if(r&&r.error)console.warn('[PhysicsHub] Exam audit RPC rejected',r.error);}).catch(function(e){console.warn('[PhysicsHub] Exam audit RPC unavailable',e);});
    var map={'attempt-started':'exam-started','tab-hidden':'exam-tab-violation','fullscreen-exit':'exam-fullscreen-exit','fullscreen-returned':'exam-fullscreen-returned','heartbeat':'exam-heartbeat','attempt-ended':'exam-ended'};
    if(map[type]&&typeof window.hvSendAssignmentRealtime==='function')window.hvSendAssignmentRealtime(map[type],{assignmentId:String(hv47RunnerAssignment.id),studentId:String((window.currentUser||{}).studentId||''),event:type,durationSeconds:event.durationSeconds});
    hv47ScheduleDraftSave();return Promise.resolve(true);
  }
  function hv47StartAuditHeartbeat(){if(hv47HeartbeatTimer)clearInterval(hv47HeartbeatTimer);hv47HeartbeatTimer=setInterval(function(){if(hv47RunnerAssignment&&!hv47RunnerSubmitting)hv47AuditEvent('heartbeat');},20000);}
  function hv47StopAuditHeartbeat(){if(hv47HeartbeatTimer){clearInterval(hv47HeartbeatTimer);hv47HeartbeatTimer=null;}}
  function hv47DraftIdentity(assignmentId){
    var actor=null;
    try { if (typeof currentUser !== 'undefined' && currentUser) actor=currentUser; } catch (_) {}
    if(!actor)actor=window.currentUser||{};
    var auth=String(actor.authId||actor.auth_id||'');
    // New drafts are always scoped by Supabase Auth identity, never by class/name.
    return 'hv_draft_'+(auth||'legacy-unclaimed')+'_'+String(assignmentId||'');
  }
  function hv47DraftDb(){
    if(!window.indexedDB)return Promise.reject(new Error('IndexedDB không khả dụng.'));
    if(hv47DraftDbPromise)return hv47DraftDbPromise;
    hv47DraftDbPromise=new Promise(function(resolve,reject){
      var request=indexedDB.open('hv-exam-runner-v1',1);
      request.onupgradeneeded=function(){var db=request.result;if(!db.objectStoreNames.contains('attempts'))db.createObjectStore('attempts',{keyPath:'key'});};
      request.onsuccess=function(){resolve(request.result);};request.onerror=function(){reject(request.error||new Error('Không mở được IndexedDB.'));};
    });
    return hv47DraftDbPromise;
  }
  function hv47DraftTransaction(mode,action){
    return hv47DraftDb().then(function(db){return new Promise(function(resolve,reject){
      var tx=db.transaction('attempts',mode),store=tx.objectStore('attempts'),request=action(store);
      var result;
      if(request){request.onsuccess=function(){result=request.result;};request.onerror=function(){reject(request.error);};}
      tx.oncomplete=function(){resolve(result);};tx.onerror=function(){reject(tx.error||new Error('Giao dịch lưu nháp thất bại.'));};tx.onabort=function(){reject(tx.error||new Error('Giao dịch IndexedDB bị hủy.'));};
    });});
  }
  function hv47RunnerAnswerRoot(){var runner=document.getElementById('hvQuizAttempt');if(runner&&!runner.classList.contains('hidden')&&document.body&&document.body.classList.contains('hv-runner-open'))return runner;return document.getElementById('tab-submit')||document;}
  function hv47UniqueOptionIndices(nodes){var seen=new Set(),out=[];(nodes||[]).forEach(function(node){var value=Number(node&&node.value);if(Number.isInteger(value)&&value>=0&&!seen.has(value)){seen.add(value);out.push(value);}});return out;}
  function hv47ReadRunnerAnswers(){
    var assignment=hv47RunnerAssignment;if(!assignment)return {};
    var answers={},root=hv47RunnerAnswerRoot();
    (assignment.mcqs||[]).forEach(function(q,i){var all=Array.from(root.querySelectorAll('input[name="mcq-'+i+'"]')),order=hv47UniqueOptionIndices(all),nodes=all.filter(function(n){return n.checked;});answers[i]=q&&q.multipleCorrect?hv47UniqueOptionIndices(nodes):(nodes.length?Number(nodes[0].value):null);answers.__optionOrder=answers.__optionOrder||{};answers.__optionOrder[i]=order;answers.__displayKeyToOriginalKey=answers.__displayKeyToOriginalKey||{};answers.__displayKeyToOriginalKey[i]=Array.from(root.querySelectorAll('label.hv-runner-option[data-display-key]')).filter(function(label){return label.querySelector('input[name="mcq-'+i+'"]');}).map(function(label){return {displayKey:label.getAttribute('data-display-key'),originalKey:label.getAttribute('data-original-key')};});});
    (assignment.tfs||[]).forEach(function(q,i){var node=root.querySelector('input[name="tf-'+i+'"]:checked');answers['tf_'+i]=node?(node.value==='true'):null;});
    (assignment.shortAnswers||[]).forEach(function(q,i){answers['short_'+i]=hv47ShortValue(i,root)||null;});
    ((assignment.__hvRunnerQuestionRefs)||[]).forEach(function(ref){if(ref.kind!=='essay')return;var field=root.querySelector('textarea[name="essay-'+ref.index+'"]');answers['essay_'+ref.index]=field?String(field.value||''):'';});
    return answers;
  }
  function hv47EnsureSubmissionId(){if(!hv47RunnerSubmissionId)hv47RunnerSubmissionId='SUB_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);return hv47RunnerSubmissionId;}
  function hv47SaveRunnerDraft(){
    if(!hv47RunnerAssignment||hv47RunnerSubmitting)return Promise.resolve(false);
    if(typeof window.hvStudentCanWriteExamDraft==='function'&&!window.hvStudentCanWriteExamDraft(String(hv47RunnerAssignment.id)))return Promise.resolve(false);
    var id=String(hv47RunnerAssignment.id),actor=window.currentUser||{},record={key:hv47DraftIdentity(id),authId:String(actor.authId||actor.auth_id||''),tabId:String(window.hvStudentTabId||''),assignmentId:id,submissionId:hv47EnsureSubmissionId(),answers:hv47ReadRunnerAnswers(),startedAt:hv47RunnerStartedAt||Date.now(),durationMs:hv47RunnerDurationMs||0,lastNow:hv47RunnerLastNow||Date.now(),endAt:hv47RunnerEndAt||0,seed:hv47RunnerSeed||'',attemptNo:Number(window.__hvExamAttemptNo)||1,antiCheatEvents:hv47AuditEvents.slice(-120),updatedAt:Date.now()};
    return hv47DraftTransaction('readwrite',function(store){return store.put(record);}).then(function(){var status=document.getElementById('hvDraftSaveStatus');if(status){var t=new Date();status.textContent='Đã lưu nháp lúc '+[t.getHours(),t.getMinutes(),t.getSeconds()].map(function(x){return String(x).padStart(2,'0');}).join(':');}return true;}).catch(function(error){console.warn('[PhysicsHub] Không lưu được bản nháp IndexedDB',error);return false;});
  }
  function hv47ScheduleDraftSave(){if(hv47DraftTimer)clearTimeout(hv47DraftTimer);hv47DraftTimer=setTimeout(function(){hv47DraftTimer=null;hv47SaveRunnerDraft();},350);}
  function hv47ApplyRunnerDraft(record){
    var answers=record&&record.answers||{};
    if(record&&record.submissionId)hv47RunnerSubmissionId=String(record.submissionId);
    Object.keys(answers).forEach(function(key){
      if(/^\d+$/.test(key)){
        var value=answers[key],inputs=Array.from(hv47RunnerAnswerRoot().querySelectorAll('input[name="mcq-'+key+'"]'));
        inputs.forEach(function(input){input.checked=Array.isArray(value)?value.map(Number).includes(Number(input.value)):value!=null&&Number(value)===Number(input.value);});
      }else if(key.indexOf('tf_')===0){var index=key.slice(3),value=answers[key],scope=hv47RunnerAnswerRoot();var node=Array.from(scope.querySelectorAll('input[name="tf-'+index+'"]')).find(function(input){return (input.value==='true')===value;});if(node)node.checked=true;
      }else if(key.indexOf('short_')===0){var index=key.slice(6),value=String(answers[key]||'').replace(/\./g,',').slice(0,4),scope=hv47RunnerAnswerRoot(),root=scope.querySelector('.hv-short-grid[data-hv-short-scope="student"][data-hv-short-index="'+index+'"]');if(root){var cells=Array.from(root.querySelectorAll('[data-hv-short-cell]'));cells.forEach(function(input,i){input.value=value[i]||'';});var quick=root.querySelector('[data-hv-short-value]');if(quick)quick.value=value;try{root.dataset.hvShortCells=JSON.stringify(cells.map(function(input){return input.value||' ';}));}catch(_){}}
      }else if(key.indexOf('essay_')===0){var index=key.slice(6),field=hv47RunnerAnswerRoot().querySelector('textarea[name="essay-'+index+'"]');if(field)field.value=String(answers[key]||'');}
    });
    if(record.startedAt)hv47RunnerStartedAt=Number(record.startedAt)||hv47RunnerStartedAt;
    if(record.durationMs!==undefined)hv47RunnerDurationMs=Math.max(0,Number(record.durationMs)||0);
    if(record.lastNow!==undefined)hv47RunnerLastNow=Math.max(hv47RunnerLastNow,Number(record.lastNow)||0);
    if(record.endAt!==undefined)hv47RunnerEndAt=Number(record.endAt)||0;
    if(record.seed)hv47RunnerSeed=String(record.seed);
    if(Array.isArray(record.antiCheatEvents))hv47AuditEvents=record.antiCheatEvents.slice(-120);
    hv47WriteTimerState(hv47RunnerAssignment.id,{startedAt:hv47RunnerStartedAt,durationMs:hv47RunnerDurationMs,lastNow:hv47RunnerLastNow,endAt:hv47RunnerEndAt,seed:hv47RunnerSeed,submissionId:hv47EnsureSubmissionId(),attemptNo:Number(window.__hvExamAttemptNo)||1});
    if(hv47RunnerTimer){clearInterval(hv47RunnerTimer);hv47RunnerTimer=null;}
    hv47RenderTimer();if(hv47RunnerEndAt)hv47RunnerTimer=setInterval(hv47RenderTimer,1000);
    window.hvQuizUpdateSheet&&window.hvQuizUpdateSheet();
    if(record.updatedAt&&Date.now()-Number(record.updatedAt)>0)window.showToast&&window.showToast('Đã khôi phục bản nháp làm bài trên thiết bị này.','info');
  }
  function hv47RestoreRunnerDraft(){
    if(!hv47RunnerAssignment)return Promise.resolve(null);
    var id=String(hv47RunnerAssignment.id),key=hv47DraftIdentity(id);
    return hv47DraftTransaction('readonly',function(store){return store.get(key);}).then(function(record){
      if(record&&String(record.assignmentId)===id){hv47ApplyRunnerDraft(record);return record;}
      return null;
    }).catch(function(error){console.warn('[PhysicsHub] Không khôi phục được bản nháp IndexedDB',error);return null;});
  }
  function hv47DeleteRunnerDraft(assignmentId){var id=String(assignmentId||'');if(!id)return Promise.resolve(false);return hv47DraftTransaction('readwrite',function(store){return store.delete(hv47DraftIdentity(id));}).then(function(){return true;}).catch(function(){return false;});}
  function hv47TimerStorageKey(assignmentId){return 'hv_exam_runner_timer:'+hv47DraftIdentity(assignmentId);}
  function hv47ReadTimerState(assignmentId){try{return JSON.parse(localStorage.getItem(hv47TimerStorageKey(assignmentId))||'null');}catch(_){return null;}}
  function hv47WriteTimerState(assignmentId,state){try{localStorage.setItem(hv47TimerStorageKey(assignmentId),JSON.stringify(state));}catch(_){}}
  function hv47ClearTimerState(assignmentId){try{localStorage.removeItem(hv47TimerStorageKey(assignmentId));}catch(_){}}
  function hv47SeededRandom(seed){var h=2166136261;for(var i=0;i<String(seed).length;i++){h^=String(seed).charCodeAt(i);h=Math.imul(h,16777619);}return function(){h+=0x6D2B79F5;var t=h;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
  function hv47SeededShuffle(items,seed){var out=items.slice(),random=hv47SeededRandom(seed);for(var i=out.length-1;i>0;i--){var j=Math.floor(random()*(i+1)),tmp=out[i];out[i]=out[j];out[j]=tmp;}return out;}
  function hv47ShuffleRefs(refs,assignment,seed){
    var config=assignment.examConfig||assignment.exam_config||{};if(!(config.shuffle_questions||config.shuffleQuestions))return refs;
    var sections=[],bySection=new Map();refs.forEach(function(ref){var section=ref.section||(ref.kind==='tfGroup'?'tfGroup':ref.kind);if(!bySection.has(section)){bySection.set(section,[]);sections.push(section);}bySection.get(section).push(ref);});
    return sections.reduce(function(all,section){return all.concat(hv47SeededShuffle(bySection.get(section),seed+':'+section));},[]);
  }
  if(!window.__hv47DraftEventsInstalled){
    window.__hv47DraftEventsInstalled=true;
    if(document.addEventListener){
      document.addEventListener('input',function(e){if(e.target&&e.target.closest&&e.target.closest('#hvQuizAttempt'))hv47ScheduleDraftSave();},true);
      document.addEventListener('change',function(e){if(e.target&&e.target.closest&&e.target.closest('#hvQuizAttempt'))hv47ScheduleDraftSave();},true);
      document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')hv47SaveRunnerDraft();});
    }
    if(window.addEventListener)window.addEventListener('pagehide',function(){hv47SaveRunnerDraft();});
    if(document.addEventListener){
      document.addEventListener('visibilitychange',function(){if(!hv47RunnerAssignment||hv47RunnerSubmitting)return;if(document.visibilityState==='hidden'){hv47HiddenAt=Date.now();hv47AuditEvent('tab-hidden');var cfg=hv47RunnerAssignment.examConfig||hv47RunnerAssignment.exam_config||{},limit=Number(cfg.autoSubmitOnViolations||cfg.auto_submit_on_violations||0);if(limit>0&&hv47AuditEvents.filter(function(x){return x.event==='tab-hidden'||x.event==='fullscreen-exit';}).length>=limit&&!hv47AutoViolationSubmit){hv47AutoViolationSubmit=true;window.showToast&&window.showToast('Đã vượt ngưỡng vi phạm. Hệ thống tự động thu bài.','error');setTimeout(function(){window.hvConfirmQuizSubmit&&window.hvConfirmQuizSubmit(true);},250);}}else if(hv47HiddenAt){var away=Math.max(0,Math.round((Date.now()-hv47HiddenAt)/1000));hv47HiddenAt=0;hv47AuditEvent('tab-returned',{durationSeconds:away});}});
      document.addEventListener('fullscreenchange',function(){if(!hv47RunnerAssignment||hv47RunnerSubmitting)return;if(document.fullscreenElement){if(hv47FullscreenExitedAt){var away=Math.max(0,Math.round((Date.now()-hv47FullscreenExitedAt)/1000));hv47FullscreenExitedAt=0;hv47AuditEvent('fullscreen-returned',{durationSeconds:away});}hv47FullscreenWasActive=true;}else if(hv47FullscreenWasActive){hv47FullscreenWasActive=false;hv47FullscreenExitedAt=Date.now();hv47AuditEvent('fullscreen-exit');var cfg=hv47RunnerAssignment.examConfig||hv47RunnerAssignment.exam_config||{},limit=Number(cfg.autoSubmitOnViolations||cfg.auto_submit_on_violations||0);if(limit>0&&hv47AuditEvents.filter(function(x){return x.event==='tab-hidden'||x.event==='fullscreen-exit';}).length>=limit&&!hv47AutoViolationSubmit){hv47AutoViolationSubmit=true;setTimeout(function(){window.hvConfirmQuizSubmit&&window.hvConfirmQuizSubmit(true);},250);}}});
    }
  }
  var hv47OldStartSubmit=window.startSubmitFromAssignment;
  var hv47FocusBarDisplayBeforeRunner=null;
  function hv47EnsureRunnerRoot(){
    var root=document.getElementById('hvQuizAttempt');
    if(!root){root=document.createElement('section');root.id='hvQuizAttempt';root.classList.add('hidden');root.setAttribute('aria-hidden','true');}
    // The runner must be a direct body child. Keeping it inside #tab-submit lets
    // Focus Mode hide the entire exam after the legacy initializer switches tabs.
    if(root.parentElement!==document.body)document.body.appendChild(root);
    root.classList.remove('hidden');
    root.style.display='flex';
    root.style.zIndex='9500';
    return root;
  }
  function hv47DisableFocusMode(){
    if(document.body&&document.body.classList)document.body.classList.remove('hv-focus','hv-focus-mode');
    if(document.documentElement&&document.documentElement.classList)document.documentElement.classList.remove('hv-focus','hv-focus-mode');
    var bar=document.getElementById('hvFocusBar');
    if(bar){
      if(hv47FocusBarDisplayBeforeRunner===null)hv47FocusBarDisplayBeforeRunner=bar.style?String(bar.style.display||''):'';
      bar.classList.add('hidden');bar.style.display='none';bar.setAttribute('aria-hidden','true');
    }
  }
  function hv47RunnerHideLegacy(){
    ['splitView','normalView','mcqArea','tfArea','assignmentBriefPanel','currentAssignmentBanner'].forEach(function(id){var el=document.getElementById(id);if(el){el.classList.add('hidden');el.setAttribute('aria-hidden','true');}});
    hv47DisableFocusMode();
    var oldTitle=document.getElementById('submitHeaderTitle');if(oldTitle)oldTitle.classList.add('hidden');
    hv47EnsureRunnerRoot();
  }
  function hv47RunnerRestoreLegacy(){
    hv47RunnerGeneration++;
    var root=document.getElementById('hvQuizAttempt');if(root){root.classList.add('hidden');root.style.display='none';root.innerHTML='';}
    ['splitView','normalView'].forEach(function(id){var el=document.getElementById(id);if(el){el.classList.remove('hidden');el.removeAttribute('aria-hidden');}});
    var focusBar=document.getElementById('hvFocusBar');
    if(focusBar){focusBar.classList.remove('hidden');focusBar.style.display='';focusBar.removeAttribute('aria-hidden');}
    hv47FocusBarDisplayBeforeRunner=null;
    var title=document.getElementById('submitHeaderTitle');if(title)title.classList.remove('hidden');
    if(document.body&&document.body.classList)document.body.classList.remove('hv-runner-open','hv-focus','hv-focus-mode');
    if(document.documentElement&&document.documentElement.classList)document.documentElement.classList.remove('hv-focus','hv-focus-mode');
    if(hv47RunnerTimer){clearInterval(hv47RunnerTimer);hv47RunnerTimer=null;}
    hv47RunnerEndAt=0;hv47RunnerSubmitting=false;hv47RunnerRefs=[];hv47RunnerAssignment=null;hv47RunnerSubmissionId='';hv47StopAuditHeartbeat();hv47AuditEvents=[];hv47HiddenAt=0;hv47FullscreenWasActive=false;hv47FullscreenExitedAt=0;hv47AutoViolationSubmit=false;try{delete window.__hvExamSubmissionId;}catch(_){}
  }
  function hv47RenderRunner(){
    var root=hv47EnsureRunnerRoot();if(!hv47RunnerAssignment)return;
    var a=hv47RunnerAssignment,refs=hv47RunnerRefs;
    var nav=refs.map(function(ref,i){return '<button type="button" class="hv-runner-nav-item" data-hv-nav-index="'+i+'" onclick="hvQuizJumpTo('+i+')" aria-label="Đến '+hv47Escape(ref.label||('Câu '+(i+1)))+'">'+(i+1)+'</button>';}).join('');
    var list='',lastSection='';
    refs.forEach(function(ref,i){
      var section=ref.section||(ref.kind==='tfGroup'?'tfGroup':ref.kind==='short'?'short':ref.kind==='essay'?'essay':'mcq');
      if(section!==lastSection){list+='<section class="hv-runner-section"><h3 class="hv-runner-section-title">'+hv47SectionTitle(section)+'</h3>';lastSection=section;}
      list+=window.hvRenderQuizQuestion(ref,i);
      var next=refs[i+1],nextSection=next&&(next.section||(next.kind==='tfGroup'?'tfGroup':next.kind==='short'?'short':next.kind==='essay'?'essay':'mcq'));
      if(!next||nextSection!==section)list+='</section>';
    });
    var globalContext=String(a.readingPassage||a.reading_passage||a.sharedContext||a.shared_context||'').trim();
    root.innerHTML='<div class="hv-runner-shell"><header class="hv-runner-topbar"><button type="button" class="hv-runner-exit" onclick="hvExitQuizRunner()" aria-label="Quay lại danh sách bài"><i class="fa-solid fa-arrow-left"></i><span>Thoát</span></button><nav id="hvQuizTopNavigator" class="hv-runner-top-navigator" aria-label="Chuyển nhanh câu hỏi">'+nav+'</nav><div class="hv-runner-time" id="hvQuizTimer">--:--</div><button type="button" class="hv-runner-submit" onclick="hvConfirmQuizSubmit()"><i class="fa-solid fa-paper-plane"></i><span>Nộp bài</span></button></header><main class="hv-runner-scroll"><div class="hv-runner-intro"><span>PHYSICS HUB · PHÒNG LÀM BÀI</span><h2>'+hv47Escape(a.title||a.topic||'Bài kiểm tra')+'</h2><p>'+hv47Escape(a.topic||'')+' · '+refs.length+' câu hỏi</p><small id="hvQuizAnsweredCount">0/'+refs.length+' câu đã trả lời</small><small id="hvQuizRemainingText">Còn '+refs.length+' câu chưa trả lời</small><small id="hvDraftSaveStatus" aria-live="polite">Bản nháp sẽ tự lưu trên thiết bị</small>'+(globalContext?'<div class="hv-runner-global-context">'+hv47Rich(globalContext,a)+'</div>':'')+'</div><div id="hvQuizQuestionList" class="hv-runner-question-list">'+list+'</div></main></div>';
    root.classList.remove('hidden');root.setAttribute('aria-hidden','false');
    var questionRoot=root.querySelector('#hvQuizQuestionList');
    hv47RenderRichMedia(questionRoot,a).then(function(){return hv47RestoreRunnerDraft();}).then(function(){try{var userId=window.currentUser&&(window.currentUser.authId||window.currentUser.auth_id||window.currentUser.id)||'anonymous',flagKey='hv_exam_flags_'+String(userId)+'_'+String(a.id),flagged=JSON.parse(localStorage.getItem(flagKey)||'[]');flagged.forEach(function(i){var card=document.getElementById('hvQuizQuestion-'+Number(i)),navItem=document.querySelector('[data-hv-nav-index=\"'+Number(i)+'\"]');if(card){card.classList.add('hv-question-flagged');var btn=card.querySelector('[data-hv-flag-index]');if(btn){btn.setAttribute('aria-pressed','true');btn.textContent='⚑ Đã đánh dấu';}}if(navItem)navItem.classList.add('is-flagged');});}catch(_){}window.hvQuizUpdateSheet&&window.hvQuizUpdateSheet();});
    window.hvQuizUpdateSheet();
  }
  window.hvQuizToggleFlag=function(index){var card=document.getElementById('hvQuizQuestion-'+Number(index));if(!card)return false;var flagged=card.classList.toggle('hv-question-flagged'),button=card.querySelector('[data-hv-flag-index]');if(button){button.setAttribute('aria-pressed',flagged?'true':'false');button.textContent=flagged?'⚑ Đã đánh dấu':'⚑ Đánh dấu xem lại';}var nav=document.querySelector('[data-hv-nav-index=\"'+Number(index)+'\"]');if(nav)nav.classList.toggle('is-flagged',flagged);try{var userId=window.currentUser&&(window.currentUser.authId||window.currentUser.auth_id||window.currentUser.id)||'anonymous',key='hv_exam_flags_'+String(userId)+'_'+String(hv47RunnerAssignment&&hv47RunnerAssignment.id||''),list=JSON.parse(localStorage.getItem(key)||'[]');list=list.filter(function(x){return Number(x)!==Number(index);});if(flagged)list.push(Number(index));localStorage.setItem(key,JSON.stringify(list));}catch(_){}return flagged;};
  window.hvQuizJumpTo=function(index){var next=Number(index),target=document.getElementById('hvQuizQuestion-'+next);document.querySelectorAll('[data-hv-nav-index]').forEach(function(button){button.classList.toggle('is-current',Number(button.dataset.hvNavIndex)===next);});if(target)target.scrollIntoView({behavior:'smooth',block:'start'});};
  window.hvQuizUpdateSheet=function(){
    var refs=hv47RunnerRefs,answered=0;
    refs.forEach(function(ref,i){var yes=!!window.hvQuizIsAnswered(ref);if(yes)answered++;var button=document.querySelector('[data-hv-nav-index="'+i+'"]');if(button){button.classList.toggle('is-answered',yes);button.classList.toggle('is-current',false);button.setAttribute('aria-pressed',yes?'true':'false');}});
    var count=document.getElementById('hvQuizAnsweredCount');if(count)count.textContent=answered+'/'+refs.length+' câu đã trả lời';
    var remaining=document.getElementById('hvQuizRemainingText');if(remaining)remaining.textContent='Còn '+(refs.length-answered)+' câu chưa trả lời';
    return {answered:answered,total:refs.length,remaining:refs.length-answered};
  };
  function hv47RenderTimer(){var node=document.getElementById('hvQuizTimer');if(!node)return;if(!hv47RunnerEndAt){node.classList.add('hidden');node.textContent='';return;}var observed=Date.now();hv47RunnerLastNow=Math.max(hv47RunnerLastNow||0,observed);var stored=hv47ReadTimerState(hv47RunnerAssignment&&hv47RunnerAssignment.id);if(stored){stored.lastNow=hv47RunnerLastNow;stored.durationMs=hv47RunnerDurationMs;stored.startedAt=hv47RunnerStartedAt;stored.endAt=hv47RunnerEndAt;stored.seed=hv47RunnerSeed;stored.submissionId=hv47EnsureSubmissionId();stored.attemptNo=Number(window.__hvExamAttemptNo)||1;hv47WriteTimerState(hv47RunnerAssignment.id,stored);}var seconds=Math.max(0,Math.ceil((hv47RunnerEndAt-hv47RunnerLastNow)/1000)),mm=String(Math.floor(seconds/60)).padStart(2,'0'),ss=String(seconds%60).padStart(2,'0');node.classList.remove('hidden');node.textContent=mm+':'+ss;node.classList.toggle('is-warning',seconds<=300);if(seconds<=0){if(hv47RunnerTimer){clearInterval(hv47RunnerTimer);hv47RunnerTimer=null;}window.hvConfirmQuizSubmit(true);}}
  function hv47StartTimer(a){
    if(hv47RunnerTimer){clearInterval(hv47RunnerTimer);hv47RunnerTimer=null;}
    var config=a.examConfig||a.exam_config||{},minutes=Math.max(0,Number(a.timeLimit||config.timeLimit||config.time_limit)||0),state=hv47ReadTimerState(a.id);
    if(state&&state.startedAt&&state.seed){hv47RunnerStartedAt=Number(state.startedAt)||Date.now();hv47RunnerDurationMs=state.durationMs!=null?Math.max(0,Number(state.durationMs)||0):minutes*60000;hv47RunnerLastNow=Math.max(Number(state.lastNow)||0,Date.now());hv47RunnerEndAt=hv47RunnerDurationMs>0?hv47RunnerStartedAt+hv47RunnerDurationMs:0;hv47RunnerSeed=String(state.seed||'');if(state.submissionId)hv47RunnerSubmissionId=String(state.submissionId);}
    else{hv47RunnerStartedAt=Date.now();hv47RunnerDurationMs=minutes*60000;hv47RunnerLastNow=hv47RunnerStartedAt;hv47RunnerEndAt=hv47RunnerDurationMs>0?hv47RunnerStartedAt+hv47RunnerDurationMs:0;hv47RunnerSeed=hv47RunnerSeed||(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2));hv47EnsureSubmissionId();}
    hv47EnsureSubmissionId();
    // Derive the deadline from a fixed start + fixed duration; persist a monotone observed clock
    // so moving the device clock backwards cannot increase the remaining time after reload.
    hv47WriteTimerState(a.id,{startedAt:hv47RunnerStartedAt,durationMs:hv47RunnerDurationMs,lastNow:hv47RunnerLastNow,endAt:hv47RunnerEndAt,seed:hv47RunnerSeed,submissionId:hv47RunnerSubmissionId,attemptNo:Number(window.__hvExamAttemptNo)||1});
    window.hvExamAttemptSeed=hv47RunnerSeed;
    hv47RenderTimer();if(hv47RunnerEndAt)hv47RunnerTimer=setInterval(hv47RenderTimer,1000);
    if(!state||!state.startedAt){hv47AuditEvents=[];hv47AuditEvent('attempt-started');}else{hv47AuditEvent('heartbeat');}
    hv47StartAuditHeartbeat();
  }
  window.hvConfirmQuizSubmit=function(auto){
    if(hv47RunnerSubmitting)return;
    var state=window.hvQuizUpdateSheet(),message=auto?'Đã hết thời gian. Hệ thống sẽ nộp bài ngay.':'Em đã trả lời '+state.answered+'/'+state.total+' câu. Còn '+state.remaining+' câu chưa trả lời. Em có chắc chắn muốn nộp bài?';
    var submit=function(){return hv47SubmitRunner();};
    if(auto)return submit();
    if(typeof window.showConfirm==='function')window.showConfirm('Xác nhận nộp bài',message,submit);
    else if(typeof window.confirm!=='function'||window.confirm(message))submit();
  };
  async function hv47SubmitRunner(){
    if(hv47RunnerSubmitting)return false;hv47RunnerSubmitting=true;
    try{
      if(typeof window.handleStudentSubmitHomework!=='function')throw new Error('Không tìm thấy hàm lưu bài nộp.');
      window.__hvExamSubmissionId=hv47EnsureSubmissionId();
      var savedResult=await window.handleStudentSubmitHomework({preventDefault:function(){}});
      if(!savedResult||savedResult.ok!==true){hv47RunnerSubmitting=false;await hv47SaveRunnerDraft();return false;}
      var savedSubmission=savedResult.submission||null;
      var savedSubmissionId=String(savedSubmission&&savedSubmission.id||'');
      var submittedAssignmentId=String(savedResult.assignmentId||hv47CurrentAssignmentId()||'');
      // Server/local save returned an explicit receipt: now the recoverable draft can be removed.
      await hv47DeleteRunnerDraft(submittedAssignmentId);
      hv47ClearTimerState(submittedAssignmentId);
      // Save confirmation is explicit. Never infer success from a cleared assignment context.
      hv47RunnerRestoreLegacy();
      if(typeof window.hvClearStudentAssignmentContext==='function')window.hvClearStudentAssignmentContext();
      else hv47SetAssignmentContext(null);
      try{delete window.__hvExamSubmissionId;}catch(_){}
      if(typeof window.switchTab==='function')window.switchTab('submit');
      window.setTimeout(function(){
        var list=document.getElementById('mySubmissionsList');
        if(!list)return;
        var cards=list.querySelectorAll('[data-submission-id]'),target=null;
        for(var i=0;i<cards.length;i++){if(String(cards[i].getAttribute('data-submission-id')||'')===savedSubmissionId){target=cards[i];break;}}
        var focusTarget=target||list;
        if(typeof focusTarget.scrollIntoView==='function')focusTarget.scrollIntoView({behavior:'smooth',block:'center'});
        if(savedSubmission&&savedSubmission.examGradeServer&&savedSubmissionId&&typeof window.hvStudentLoadExamResult==='function'){
          window.hvStudentLoadExamResult(savedSubmissionId);
        }
      },0);
      return true;
    }catch(error){hv47RunnerSubmitting=false;try{await hv47SaveRunnerDraft();}catch(_){}window.showToast&&window.showToast('Nộp bài chưa thành công: '+String(error&&error.message||error).slice(0,180),'error');return false;}
  }
  window.hvExitQuizRunner=function(){
    var close=function(){try{if(typeof window.discardAssignmentContext==='function')window.discardAssignmentContext();else{if(typeof window.cancelAssignmentContext==='function')window.cancelAssignmentContext();hv47SetAssignmentContext(null);}}catch(_){}hv47RunnerRestoreLegacy();if(typeof window.switchTab==='function')window.switchTab('assignments');};
    if(typeof window.showConfirm==='function')window.showConfirm('Thoát phòng làm bài?','Các đáp án chưa nộp sẽ không được gửi. Em có muốn thoát không?',close);else if(window.confirm('Thoát phòng làm bài? Các đáp án chưa nộp sẽ không được gửi.'))close();
  };
  window.hvStartQuizRunner=function(id){
    hv47SetAssignmentContext(id);
    var a=hv47GetAssignments().find(function(x){return String(x.id)===String(id);});
    if(!a)return false;
    var isQuiz=typeof window.hvIsQuizAssignment==='function'&&window.hvIsQuizAssignment(a);
    if(!isQuiz)return false;
    var refs=window.hvQuizQuestionRefs(a)||[];
    if(!refs.length){console.error('[PhysicsHub] Quiz assignment has no renderable question refs',a.id);return false;}
    var timerState=hv47ReadTimerState(a.id),cfg=a.examConfig||a.exam_config||{},actor=window.currentUser||{},studentId=String(actor.studentId||actor.student_id||''),maxAttempts=Math.max(0,Number(cfg.max_attempts!=null?cfg.max_attempts:(cfg.maxAttempts!=null?cfg.maxAttempts:1))||0);
    var pastAttempts=(window.submissionsData||[]).filter(function(row){return String(row.assignmentId||row.assignment_id||'')===String(a.id)&&String(row.studentId||row.student_id||'')===studentId;}).length;
    var attemptNo=Number(timerState&&timerState.attemptNo)||pastAttempts+1;
    if(!timerState&&maxAttempts>0&&pastAttempts>=maxAttempts){window.showToast&&window.showToast('Em đã sử dụng hết '+maxAttempts+' lượt làm bài cho phép.','error');return false;}
    var attemptSeed=String(timerState&&timerState.seed||('physics-hub|'+studentId+'|'+String(a.id)+'|'+attemptNo));
    window.__hvExamAttemptNo=attemptNo;hv47RunnerSeed=attemptSeed;window.hvExamAttemptSeed=attemptSeed;
    refs=hv47ShuffleRefs(refs,a,attemptSeed);
    hv47RunnerAssignment=a;hv47RunnerRefs=refs;window.hvQuizCurrentAssignmentId=a.id;window.hvQuizCurrentQuestionRefs=refs;
    var runnerGeneration=++hv47RunnerGeneration;
    try{
      // Pre-mount before the legacy initializer, then re-parent afterwards in
      // case that initializer switches tabs or re-renders #tab-submit.
      var root=hv47EnsureRunnerRoot();
      if(typeof hv47OldStartSubmit==='function')hv47OldStartSubmit.call(window,id);
      else if(typeof window.switchTab==='function')window.switchTab('submit');
      // Run after legacy zero-delay callbacks as well. If rendering fails or
      // the learner exits immediately, this callback restores the old UI
      // instead of allowing Focus Mode to hide the entire submit surface.
      window.setTimeout(function(){
        if(runnerGeneration!==hv47RunnerGeneration){if(!hv47RunnerAssignment)hv47RunnerRestoreLegacy();return;}
        if(!hv47RunnerAssignment||String(hv47RunnerAssignment.id)!==String(id)){hv47RunnerRestoreLegacy();return;}
        try{
          hv47RunnerHideLegacy();
          var liveRoot=hv47EnsureRunnerRoot();
          liveRoot.classList.remove('hidden');liveRoot.style.display='flex';liveRoot.style.zIndex='9500';liveRoot.setAttribute('aria-hidden','false');
        }catch(lateError){
          console.error('[PhysicsHub] Late Exam Runner visibility repair failed',lateError);
          hv47RunnerRestoreLegacy();
          if(typeof window.showToast==='function')window.showToast('Không thể giữ phòng làm bài hiển thị. Vui lòng mở lại bài kiểm tra.','error');
        }
      },0);
      hv47SetAssignmentContext(id);
      root=hv47EnsureRunnerRoot();
      hv47RunnerHideLegacy();
      if(document.body&&document.body.classList)document.body.classList.add('hv-runner-open');
      hv47RenderRunner();
      root=hv47EnsureRunnerRoot();
      root.classList.remove('hidden');root.style.display='flex';root.style.zIndex='9500';root.setAttribute('aria-hidden','false');
      hv47StartTimer(a);
      return true;
    }catch(err){
      console.error('[PhysicsHub] Could not render Exam Runner',err);
      hv47RunnerRestoreLegacy();
      if(typeof window.showToast==='function')window.showToast('Không thể mở phòng làm bài: '+String(err&&err.message||err).slice(0,160),'error');
      return false;
    }
  };
  window.startSubmitFromAssignment=function(id){
    var a=hv47GetAssignments().find(function(x){return String(x.id)===String(id);});
    if(a&&typeof window.hvIsQuizAssignment==='function'&&window.hvIsQuizAssignment(a)){
      var cfg=a.examConfig||a.exam_config||{},now=Date.now();
      var start=Date.parse(cfg.start_time||cfg.startTime||''),end=Date.parse(cfg.end_time||cfg.endTime||a.deadline||'');
      if(Number.isFinite(start)&&start>now){if(window.showToast)window.showToast('Bài thi chưa đến giờ mở.','info');return false;}
      if(Number.isFinite(end)&&end<now&&!(cfg.allowLate===true||cfg.allow_late===true||a.allowLate===true)){if(window.showToast)window.showToast('Bài thi đã đóng, không còn nhận lượt làm mới.','error');return false;}
      if(!window.hvStartQuizRunner(id)&&typeof window.showToast==='function')window.showToast('Không mở được phòng làm bài trắc nghiệm. Hãy tải lại trang và thử lại.','error');
      return;
    }
    if(typeof hv47OldStartSubmit==='function')return hv47OldStartSubmit.apply(this,arguments);
  };
  (function hv47InstallRunnerStyle(){if(!document||!document.getElementById||!document.createElement||!document.head||document.getElementById('hv-student-runner-style'))return;var style=document.createElement('style');style.id='hv-student-runner-style';style.textContent=`
    #hvQuizAttempt{position:fixed!important;inset:0!important;z-index:9500!important;padding:0!important;margin:0!important;background:#f3f6f9!important;display:flex!important;overflow:hidden!important;color:#173448!important}
    #hvQuizAttempt.hidden{display:none!important}.hv-runner-shell{width:100%;height:100dvh;display:flex;flex-direction:column;min-height:0;background:#f3f6f9}
    .hv-runner-topbar{position:relative;z-index:5;display:flex;align-items:center;gap:10px;padding:9px 13px;background:#fff;border-bottom:1px solid #dce5ea;box-shadow:0 2px 12px rgba(20,49,66,.07);flex:none;min-height:66px}
    .hv-runner-exit{flex:none;display:inline-flex;align-items:center;gap:7px;border:1px solid #d6e0e6;border-radius:10px;padding:9px 11px;background:#fff;color:#405b6a;font-size:12px;font-weight:800}
    .hv-runner-intro small{display:inline-block;margin:8px 12px 0 0;font-size:10px;color:#708592;font-weight:800}
    .hv-runner-top-navigator{flex:1;min-width:80px;display:flex;gap:5px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;padding:4px 1px}.hv-runner-nav-item{flex:none;width:31px;height:31px;border:1px solid #cbd8df;border-radius:8px;background:#fff;color:#4b6573;font-size:11px;font-weight:900}.hv-runner-nav-item.is-answered{background:#e2f6ed;border-color:#50b98b;color:#08754d}.hv-runner-nav-item.is-current{outline:2px solid #0793a8;outline-offset:1px}.hv-runner-nav-item.is-flagged{background:#fff3d9;border-color:#e6a42a;color:#9a5a00}.hv-runner-flag-btn{border:1px solid #e7d5a9;background:#fff9e9;color:#8a5b12;border-radius:8px;padding:6px 9px;font-size:10px;font-weight:850;cursor:pointer}.hv-quiz-question-card.hv-question-flagged{border-color:#e5ad45;box-shadow:0 0 0 2px rgba(229,173,69,.12)}.hv-runner-table-wrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #dce6eb;border-radius:10px;background:#fff}.hv-runner-table-wrap table{border-collapse:collapse;min-width:max-content;width:100%;font-size:12px}.hv-runner-table-wrap th,.hv-runner-table-wrap td{border:1px solid #dce6eb;padding:8px 11px;text-align:center;white-space:nowrap}.hv-runner-table-wrap th{background:#eef5f7;font-weight:900;color:#294f60}
    .hv-runner-time{flex:none;min-width:66px;text-align:center;border-radius:9px;background:#eef4f7;padding:9px 8px;color:#264b60;font:900 15px/1 ui-monospace,monospace}.hv-runner-time.is-warning{background:#fff0e9;color:#c2410c}.hv-runner-submit{flex:none;border:0;border-radius:10px;padding:11px 15px;background:#087f95;color:#fff;font-size:12px;font-weight:900;box-shadow:0 4px 12px rgba(8,127,149,.2);display:inline-flex;align-items:center;justify-content:center;gap:7px}.hv-runner-submit:active{transform:translateY(1px)}
    .hv-runner-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px max(12px,calc((100% - 920px)/2)) 40px}.hv-runner-intro{max-width:900px;margin:0 auto 16px}.hv-runner-intro>span{font-size:9px;letter-spacing:.13em;font-weight:900;color:#07869a}.hv-runner-intro h2{font-size:clamp(19px,3vw,26px);font-weight:900;color:#153b50;margin:4px 0}.hv-runner-intro p{font-size:11px;color:#748894;margin:0}.hv-runner-global-context{margin-top:12px;padding:13px 15px;background:#fff;border:1px solid #dfe8ed;border-radius:12px;color:#405d6b;font-size:12px;line-height:1.75;box-shadow:0 2px 8px rgba(26,58,73,.035)}
    .hv-runner-question-list{max-width:900px;margin:0 auto;display:grid;gap:13px}.hv-runner-section{display:grid;gap:12px}.hv-runner-section-title{margin:9px 0 1px;padding:11px 14px;border-left:4px solid #07869a;border-radius:8px;background:#e8f2f5;color:#24495b;font-size:13px;font-weight:900;line-height:1.35}.hv-quiz-question-card{background:#fff;border:1px solid #e0e8ed;border-radius:14px;padding:16px;box-shadow:0 2px 8px rgba(26,58,73,.045);scroll-margin-top:14px;display:grid;gap:12px}.hv-runner-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.hv-runner-card-number{font-size:11px;font-weight:900;color:#087d91;background:#e7f5f7;border-radius:7px;padding:6px 9px}.hv-runner-points{font-size:10px;color:#83939c;font-weight:800}.hv-runner-context{padding:10px 12px;background:#f2f7fa;border-left:3px solid #8fb9c5;border-radius:8px;color:#486372;font-size:12px;line-height:1.7}.hv-runner-question-text{font-size:14px;line-height:1.75;font-weight:650;color:#233d4d;overflow-wrap:anywhere}.hv-runner-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hv-runner-option{display:flex;align-items:flex-start;gap:9px;min-width:0;border:1px solid #dfe8ed;border-radius:10px;padding:11px;background:#fff;cursor:pointer;transition:border-color .15s,background .15s}.hv-runner-option:has(input:checked){border-color:#159c7b;background:#edf9f3;box-shadow:inset 0 0 0 1px #159c7b}.hv-runner-option input{margin-top:3px;accent-color:#078b6b;flex:none}.hv-runner-option-letter{font-size:12px;font-weight:900;color:#16819a;flex:none}.hv-runner-option-text{font-size:12px;line-height:1.65;color:#314d5b;min-width:0;overflow-wrap:anywhere}.hv-runner-option-check{margin-left:auto;align-self:center;color:#078b6b;opacity:0}.hv-runner-option:has(input:checked) .hv-runner-option-check{opacity:1}
    .hv-runner-tf-list{display:grid;gap:0}.hv-runner-tf-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #e8eef2}.hv-runner-tf-statement{display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.7;color:#314b5b}.hv-runner-tf-statement b{color:#087f95;flex:none}.hv-runner-tf-choice{display:flex;gap:6px}.hv-runner-tf-choice label{display:inline-flex;align-items:center;gap:5px;min-width:68px;padding:8px 9px;border:1px solid #dce6eb;border-radius:9px;background:#fff;color:#45616e;font-size:11px;font-weight:800;cursor:pointer}.hv-runner-tf-choice label:has(input:checked){background:#e9f7f1;border-color:#35a77d;color:#08754d}.hv-runner-tf-choice input{accent-color:#087f68}
    .hv-student-short-grid{padding:12px;border:1px solid #dce8ed;border-radius:11px;background:#f7fafb;max-width:480px}.hv-student-short-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.hv-student-short-cell{display:grid;gap:5px;text-align:center}.hv-student-short-cell span{font-size:10px;color:#708590;font-weight:900}.hv-student-short-cell input{width:100%;height:52px;text-align:center;border:2px solid #b7ccd5;border-radius:10px;background:#fff;color:#183f50;font-size:22px;font-weight:900}.hv-student-short-cell input:focus{outline:2px solid #8dd3d9;border-color:#07869a}.hv-student-short-help{font-size:10px;color:#718590;margin:8px 0 0}.hv-runner-essay-input{width:100%;min-height:130px;resize:vertical;border:1px solid #d6e2e8;border-radius:11px;background:#fbfdfe;padding:12px;font-size:13px;line-height:1.7;color:#263f4d}.hv-runner-bottom-submit{display:flex;justify-content:space-between;align-items:center;gap:12px;max-width:900px;margin:18px auto 0;padding:13px;border:1px solid #e0e8ed;border-radius:12px;background:#fff;color:#647d89;font-size:11px;font-weight:800}
    .hv-student-image-pending{display:inline-block;padding:7px 10px;margin:5px 0;border-radius:7px;background:#f1f5f7;color:#738591;font-size:11px}.hv-student-image-error{background:#fff3ef;color:#b45309}.hv-runner-question-text .hv-exam-math-source,.hv-runner-context .hv-exam-math-source{display:inline-block;max-width:100%;overflow-x:auto}.hv-runner-question-text img,.hv-runner-option-text img,.hv-runner-context img{height:auto}
    body.hv-runner-open{overflow:hidden!important}body.hv-runner-open #appShell{overflow:hidden!important}
    /* System confirmations and feedback must always sit above the exam runner. */
    body.hv-runner-open #confirmModal,
    body.hv-runner-open .confirm-modal,
    body.hv-runner-open #toastContainer,
    body.hv-runner-open .toast-container,
    body.hv-runner-open #toastContainer .toast,
    body.hv-runner-open .toast{z-index:2147483600!important}
    body.hv-runner-open .toast{position:relative!important}
    @media(max-width:760px){.hv-runner-topbar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;padding:7px 8px;min-height:58px}.hv-runner-exit{padding:9px 10px}.hv-runner-exit span{display:none}.hv-runner-top-navigator{grid-column:1/-1;grid-row:2;min-width:0;width:100%;padding:3px 0 2px}.hv-runner-nav-item{width:29px;height:29px}.hv-runner-time{grid-column:2;grid-row:1;min-width:59px;padding:9px 5px;font-size:13px}.hv-runner-submit{grid-column:3;grid-row:1;padding:10px 11px;font-size:11px}.hv-runner-submit span{display:inline}.hv-runner-scroll{padding:12px 10px 30px}.hv-runner-intro{margin:0 2px 12px}.hv-quiz-question-card{padding:13px;gap:10px}.hv-runner-options{grid-template-columns:1fr}.hv-runner-tf-row{grid-template-columns:minmax(0,1fr);gap:8px}.hv-runner-tf-choice label{flex:1;justify-content:center}.hv-student-short-grid{max-width:100%}.hv-student-short-cells{gap:7px}.hv-student-short-cell input{height:48px}.hv-runner-section-title{font-size:12px}.hv-runner-question-text{font-size:13px}}
  `;document.head.appendChild(style);})();

  // A small authenticated-client Broadcast channel complements Postgres Changes and
  // the seven-second safe-view refresh fallback. No student data is broadcast.
  var hv47RealtimeChannel = null, hv47RealtimeStarted = false;
  async function hv47ApplyBroadcast(event, packet) {
    var payload = packet && packet.payload ? packet.payload : (packet || {});
    if (event === 'assignment-published') {
      if (window.isStudentRole && window.isStudentRole() && String(window.currentClassIdForUser || '') === String(payload.classId || '')) {
        if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') window.hvRefreshStudentAssignmentsFromCloud(true);
        else if (window.SupabaseDB && window.SupabaseDB.syncTable) window.SupabaseDB.syncTable('assignments').then(function () { window.renderStudentAssignmentsFiltered && window.renderStudentAssignmentsFiltered(); });
      }
      return;
    }
    if (event === 'student-account-removed' && window.isStudentRole && window.isStudentRole()) {
      var me=window.currentUser||{}, sameStudent=String(me.studentId||'')===String(payload.studentId||''), sameAuth=String(me.authId||'')===String(payload.authId||'');
      if(sameStudent||sameAuth){var db=hv47GetSupabaseDB();try{if(db&&db.client&&db.client.auth)await db.client.auth.signOut({scope:'local'});}catch(_){}try{localStorage.removeItem('hv_current_user');localStorage.removeItem('hv_session_token');sessionStorage.removeItem('hv_deeplink_exam_v1');}catch(_){}window.currentUser=null;window.location.reload();}
      return;
    }
    if (event === 'student-account-linked' && window.isTeacherRole && window.isTeacherRole() && hv47CurrentRosterClassId() === String(payload.classId || '')) {
      if (typeof window.renderCmStudents === 'function') window.renderCmStudents();
    }
  }
  function hv47EnsureRealtimeChannel() {
    var db = hv47GetSupabaseDB();
    var u = (typeof currentUser !== 'undefined' && currentUser) || window.currentUser || null;
    if (!u || !db || !db.client || !db.online || hv47RealtimeStarted || hv47RealtimeChannel) return hv47RealtimeChannel;
    try {
      var channel = db.client.channel('hv-assignment-sync-62519', { config: { broadcast: { self: false } } });
      channel.on('broadcast', { event: 'assignment-published' }, function (packet) { hv47ApplyBroadcast('assignment-published', packet); });
      channel.on('broadcast', { event: 'student-account-linked' }, function (packet) { hv47ApplyBroadcast('student-account-linked', packet); });
      channel.on('broadcast', { event: 'student-account-removed' }, function (packet) { hv47ApplyBroadcast('student-account-removed', packet); });
      ['exam-started','exam-tab-violation','exam-fullscreen-exit','exam-fullscreen-returned','exam-heartbeat','exam-ended'].forEach(function(event){channel.on('broadcast',{event:event},function(packet){var payload=packet&&packet.payload||{};if(window.isTeacherRole&&window.isTeacherRole()&&typeof window.dispatchEvent==='function'){try{window.dispatchEvent(new CustomEvent('hv:assignment-live-update',{detail:payload}));}catch(_){}}});});
      channel.subscribe(function (status) {
        if (status === 'SUBSCRIBED') hv47RealtimeStarted = true;
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { hv47RealtimeStarted = false; hv47RealtimeChannel = null; }
      });
      hv47RealtimeChannel = channel;
      return channel;
    } catch (error) {
      console.warn('[PhysicsHub] Assignment Broadcast channel could not start', error);
      return null;
    }
  }
  window.hvSendAssignmentRealtime = function (event, payload) {
    if (event !== 'assignment-published' && event !== 'student-account-linked' && event !== 'student-account-removed' && !['exam-started','exam-tab-violation','exam-fullscreen-exit','exam-fullscreen-returned','exam-heartbeat','exam-ended'].includes(event)) return Promise.resolve({ skipped: true });
    var channel = hv47EnsureRealtimeChannel();
    if (!channel || typeof channel.send !== 'function') return Promise.resolve({ skipped: true });
    return Promise.resolve(channel.send({ type: 'broadcast', event: event, payload: Object.assign({ at: Date.now() }, payload || {}) })).catch(function (error) {
      console.warn('[PhysicsHub] Assignment Broadcast send failed; polling fallback remains active', error);
      return { error: error && error.message || String(error) };
    });
  };
  var hv47RealtimeDb = hv47GetSupabaseDB();
  if (hv47RealtimeDb && typeof hv47RealtimeDb.startRealtime === 'function') {
    var hv47OldStartRealtime = hv47RealtimeDb.startRealtime.bind(hv47RealtimeDb);
    hv47RealtimeDb.startRealtime = function () {
      var result = hv47OldStartRealtime.apply(this, arguments);
      hv47EnsureRealtimeChannel();
      return result;
    };
  }
  if ((typeof currentUser !== 'undefined' && currentUser) || window.currentUser) { try { hv47EnsureRealtimeChannel(); } catch (_) {} }

})(window, document);
