import fs from 'node:fs/promises'
import vm from 'node:vm'
import { Marked } from 'marked'

const root = new URL('../', import.meta.url)
const input = (await fs.readFile(new URL('study-notes.md', root), 'utf8')).replace(/\r\n/g, '\n')
const bank = await fs.readFile(new URL('application-questions.js', root), 'utf8')
const applicationQuestions = vm.runInNewContext(bank + '\napplicationQuestions', {}, { timeout: 1000 })

const md = new Marked({gfm:true})
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const nonText = [ 'Cash-flow timeline', 'Bond cash flows', 'Fixed-rate bond price and required yield',
  'CAPM in the class worksheet', 'Delayed dividend', 'Project cash flows' ]
const answers = /^\$(?:399\.27|431\.21|1,056\.97|118\.65|18\.78)$|^(?:12\.30|8\.45)%$/
const themes = [
  { id:'tvm', title:'Time Value of Money', label:'TVM', chapters:'Chapters 4–5', mark:'01', key:'TVM', pages:[1,2,3], description:'Present and future value, annuities, and loans.'},
  { id:'bonds', title:'Bonds', label:'Bonds', chapters:'Chapter 7', mark:'02', key:'Bonds', pages:[4,5,6], description:'Bond prices, yields, and interest-rate changes.'},
  { id:'equity', title:'Equity', label:'Equity', chapters:'Chapters 8–10', mark:'03', key:'Equities', pages:[7,8,9], description:'Stock valuation, risk, return, and CAPM.'},
  { id:'wacc', title:'WACC', label:'WACC', chapters:'Chapter 11', mark:'04', key:'WACC', pages:[10,11], description:'Cost of capital and project decisions.'},
]
const diagramIDs = ['tvm-line','bond-line','bond-curve','capm-flow','dividend-line','project-line']
const diagramTitles = {
  'tvm-line': 'Cash flows move forward with compounding and backward with discounting',
  'bond-line': 'Six coupons of $25, with $1,000 of principal added in period 6',
  'bond-curve': 'Bond price falls as required yield rises',
  'capm-flow': 'Multiply the 6.5% market risk premium by beta of 1.2 and add the 4.5% risk-free rate to get 12.30%',
  'dividend-line': 'The first $0.50 dividend is in year 4. The value in year 3 is $25.00 and in year 0 is $18.78.',
  'project-line': 'Discount future cash flows back to period 0 at the hurdle rate. The initial outlay occurs in period 0.',
}

function rowHeaders(html) {
  return html.replace(/<table>([\s\S]*?)<\/table>/g, (_,contents)=>{
    const columns = [...contents.matchAll(/<th>([\s\S]*?)<\/th>/g)].map(m=>m[1].replace(/<[^>]*>/g,''))
    const compact = columns.length === 2
    const rendered = contents
      .replace(/<th>/g,'<th scope="col">')
      .replace(/<tr>([\s\S]*?)<\/tr>/g,(match, row)=>{
        if (!row.includes('<td>')) return match
        let index = 0
        return '<tr>' + row.replace(/<td>([\s\S]*?)<\/td>/g,(_, value)=>{
          const label = columns[index] || ''
          if (answers.test(value)) value = '<mark class="answer">'+value+'</mark>'
          if (index++===0) return '<th scope="row">'+value+'</th>'
          return '<td data-label="'+escape(label)+'">'+value+'</td>'
        }) + '</tr>'
      })
    return '<div class="table-frame"><table class="'+(compact?'two-column':'multi-column')+'">'+rendered+'</table></div>'
  })
}

function formatPage(body) {
  const sketches = new Map()
  body = body.replace(/^\*\*(.*?)\*\*\n\n```text\n([\s\S]*?)\n```/gm,(_,title,art)=>{
    const sketchIndex = nonText.indexOf(title)
    if(sketchIndex===-1) throw new Error('Unexpected diagram '+title)
    const id = diagramIDs[sketchIndex]
    sketches.set(id, [
      '<figure class="sketch" data-sketch="'+id+'">',
      '<figcaption>'+escape(title)+'</figcaption>',
      '<canvas width="700" height="170" role="img" aria-label="'+escape(diagramTitles[id])+'" hidden></canvas>',
      '<pre class="diagram-source" aria-label="'+escape(diagramTitles[id])+'">'+escape(art)+'</pre>',
      '</figure>'
    ].join('\n'))
    return '<!--sketch:'+id+'-->'
  })
  const raw = md.parse(body).replace(/<!--sketch:([a-z-]+)-->/g, (_,id)=>sketches.get(id))
  return rowHeaders(raw).replace(/<(\/?)h3>/g,'<$1h4>')
    .replace(/<strong>([^<]+)<\/strong>/g, (match,value)=>answers.test(value)?'<mark class="answer">'+value+'</mark>':match)
    .replace(/<blockquote>\s*<p><strong>(Exam Tip|Common Mistake|Memory Trick)<\/strong> · ([\s\S]*?)<\/p>\s*<\/blockquote>/g,
      (_,kind,note)=>'<aside class="margin-note"><p><strong>'+kind+'</strong> <mark>'+note+'</mark></p></aside>')
    .replace(/<code>([^<]+)<\/code>/g,(tag,formula)=>/[=×÷\/^−]|&gt;/.test(formula)?'<code class="formula">'+formula+'</code>':tag)
}

const split = [...input.matchAll(/^## (\d+)\. ([^\n]+)\n([\s\S]*?)(?=^## \d+\. |(?![\s\S]))/gm)]
if (split.length!==11) throw new Error('Expected all eleven notebook sections.')
const topics = themes.map(theme=>{
  const pages = theme.pages.map(number=>{
    const [_, index, name, body] = split[number-1]
    if (+index!==number) throw new Error('Mismatch in page '+number)
    return '<article class="entry" id="page-'+index+'"><h3 class="entry-title">'+escape(number===1?'Overview':name)+'</h3>'+formatPage(body)+'</article>'
  }).join('\n')
  return '<section class="chapter sheet" id="'+theme.id+'" aria-labelledby="'+theme.id+'-title">\n'
    + '<header class="chapter-head"><p class="chapter-number">'+theme.chapters+'</p><h2 id="'+theme.id+'-title">'+theme.title+'</h2><span class="chapter-doodle" aria-hidden="true">✧</span></header>\n'
    + pages + '</section>'
}).join('\n')
const contentNav = themes.map(t=>'<a href="#'+t.id+'"><span class="index-number" aria-hidden="true">'+t.mark+'</span>'+t.label+'</a>').join('\n')
const cards = themes.map(({key, title, chapters, description})=>{
  const count = applicationQuestions[key]?.length
  if (!count) throw new Error('No practice questions found for ' + key)
  return `      <a class="set-link" href="practice.html#${key}-application-title">
        <span class="set-chapters">${chapters}</span>
        <h3 class="set-name">${title}</h3>
        <span class="set-desc">${description}</span>
        <span class="set-action">${count} practice questions <span aria-hidden="true">↗</span></span>
      </a>`
}).join('\n')

const html = `<!doctype html>
<!-- Generated from study-notes.md with npm run build. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BUS210 Finance Exam Review · Fall 2026</title>
<link rel="stylesheet" href="assets/notebook.css">
</head>
<body id="top">
<a class="skip" href="#notes">Skip to study notes</a>
<header class="cover sheet">
  <div class="cover-type">
    <h1>BUS210 Finance Exam Review</h1>
    <p>Fall 2026 · Study notes and practice problems</p>
    <div class="cover-actions"><a href="#notes">Read study notes</a><a href="#problem-sets">Jump to problem sets <span aria-hidden="true">&nbsp;↓</span></a></div>
  </div>
  <div class="cover-doodle" aria-hidden="true"><span class="little-star">✧</span><span class="formula-card"><span>PV</span> ⇄ <span>FV</span></span><span class="large-star">✦</span></div>
</header>
<div class="layout">
  <nav class="contents" aria-label="Notebook chapters">
    <p>In this notebook</p>
    ${contentNav}
    <a class="practice-jump" href="#problem-sets"><span class="practice-mark" aria-hidden="true">↓</span> Problem Sets</a>
  </nav>
  <main class="notes" id="notes" tabindex="-1">
    ${topics}
    <section class="chapter sheet" id="problem-sets" aria-labelledby="problem-sets-title">
      <header class="chapter-head"><h2 id="problem-sets-title">Problem Sets</h2></header>
      <p class="practice-intro">Choose a topic to begin. Each set gives you feedback as you work.</p>
      <div class="practice-grid">
${cards}
      </div>
    </section>
    <div class="end"><a href="#top">↑ Back to top</a></div>
  </main>
</div>
<script src="assets/notebook.js" defer></script>
</body>
</html>
`
const target = new URL('index.html', root)
if (process.argv.includes('--check')) {
  if ((await fs.readFile(target, 'utf8')) !== html) {
    console.error('index.html is stale. Run npm run build.')
    process.exitCode = 1
  }
} else {
  await fs.writeFile(target, html)
}
