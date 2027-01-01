// jsPDF exposes page/object callbacks but no high-level tagging API. Give
// each visible text run a page-local marked content ID. Keep the logical
// paragraph together when it wraps, and map every ID back to its parent.
const ref = id => id + ' 0 R';
const array = values => '[ ' + values.join(' ') + ' ]';
const role = type => type === 'title' ? 'H1' : type === 'label' ? 'H2' : 'P';

// Preserve logical order for assistive readers, including RTL and surrogate
// pairs. Only sanitized rendered characters reach the PDF, as UTF-16BE hex.
function actualText(text) {
  let hex = 'FEFF';
  for (let i = 0; i < text.length; i++) hex += text.charCodeAt(i).toString(16).padStart(4, '0');
  return '<' + hex + '>';
}

export function journalStructure(pdf, article) {
  const api = pdf.internal;
  if (!api.events || !article) return { mark: (_block, _text, draw) => draw(), finish() {} };
  const pages = new Map();
  const blocks = [];
  let tree;
  function mark(block, text, draw) {
    const page = api.getCurrentPageInfo().pageNumber;
    if (!pages.has(page)) pages.set(page, { runs: [] });
    const { runs } = pages.get(page);
    let element = blocks.at(-1);
    if (!element || element.block !== block || element.page !== page) {
      element = { block, page, ids: [], role: role(block.type) };
      blocks.push(element);
    }
    const id = runs.length;
    runs.push(element);
    element.ids.push(id);
    api.write('/' + element.role + ' << /MCID ' + id + ' /ActualText ' + actualText(text) + ' >> BDC');
    draw();
    api.write('EMC');
  }

  function finish() {
    if (!blocks.length) return;
    pdf.__private__?.setPdfVersion?.('1.7');
    const lang = article.lang?.split('-')[0];
    pdf.setLanguage(['he','en','de','fr','es','it','pt'].includes(lang) ? lang : article.dir === 'rtl' ? 'he' : 'en');
    api.events.subscribe('putPage', ({ pageNumber, objId }) => {
      if (!pages.has(pageNumber)) return;
      pages.get(pageNumber).objId = objId;
      api.write('/StructParents ' + (pageNumber - 1) + ' /Tabs /S');
    });
    api.events.subscribe('postPutResources', () => {
      // Object IDs are regenerated on every serialization, including save().
      tree = api.newObjectDeferred();
      const doc = api.newObjectDeferred();
      const parents = api.newObjectDeferred();
      function object(id, body) {
        api.newObjectDeferredBegin(id, true);
        api.write('<< ' + body + ' >>');
        api.write('endobj');
      }
      for (const block of blocks) {
        block.id = api.newObjectDeferred();
        object(block.id, '/Type /StructElem /S /' + block.role + ' /P ' + ref(doc)
          + ' /Pg ' + ref(pages.get(block.page).objId) + ' /K ' + array(block.ids));
      }
      const numbers = [...pages].sort(([a],[b]) => a - b).map(([page, { runs }]) =>
        (page - 1) + ' ' + array(runs.map(element => ref(element.id))));
      object(parents, '/Nums ' + array(numbers));
      object(doc, '/Type /StructElem /S /Document /P ' + ref(tree) + ' /K ' + array(blocks.map(block => ref(block.id))));
      object(tree, '/Type /StructTreeRoot /K ' + ref(doc) + ' /ParentTree ' + ref(parents)
        + ' /ParentTreeNextKey ' + pdf.getNumberOfPages());
    });
    api.events.subscribe('putCatalog', () => {
      api.write('/MarkInfo << /Marked true >> /StructTreeRoot ' + ref(tree));
    });
  }
  return { mark, finish };
}
