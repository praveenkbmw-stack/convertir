import React, { useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDownToLine, ArrowLeftRight, Check, ChevronDown, FileImage, FilePlus2,
  FileText, Files, FlipHorizontal, FlipVertical, Github, Image as ImageIcon,
  LockKeyhole, Menu, Moon, RotateCw, Search, ShieldCheck, Sun, UploadCloud,
  X, Zap, Scissors, Trash2, MoveUp, MoveDown, QrCode, Palette, Type, Ruler,
  Crop, Minimize2, Maximize2, Sparkles
} from 'lucide-react'
import { PDFDocument, degrees } from 'pdf-lib'
import QRCode from 'qrcode'
import './style.css'

const toolGroups = [
  { title: 'Image tools', icon: ImageIcon, items: [
    ['PNG to JPG', 'Convert PNG images into JPG files.', 'pngjpg'],
    ['JPG to PNG', 'Convert JPG images into transparent-friendly PNG format.', 'jpgpng'],
    ['WEBP to JPG', 'Turn WEBP images into JPG files.', 'webpjpg'],
    ['JPG to WEBP', 'Create lightweight WEBP images.', 'jpgwebp'],
    ['Image Compressor', 'Reduce image file size and choose quality.', 'compress'],
    ['Image Resizer', 'Resize an image to custom dimensions.', 'resize'],
    ['Image Cropper', 'Crop the centre of an image to your chosen dimensions.', 'crop'],
    ['Image Rotator', 'Rotate an image by 90 degree steps.', 'rotate'],
    ['Image Flipper', 'Flip an image horizontally or vertically.', 'flip']
  ]},
  { title: 'PDF tools', icon: FileText, items: [
    ['Merge PDF', 'Combine multiple PDF files into one.', 'merge'],
    ['Split PDF', 'Extract selected page ranges into a new PDF.', 'split'],
    ['JPG to PDF', 'Create a PDF from one or more images.', 'jpgpdf'],
    ['Rotate PDF', 'Rotate all pages in a PDF.', 'pdfrotate'],
    ['Reorder PDF', 'Rearrange pages by entering a new page order.', 'reorder'],
    ['Delete PDF Pages', 'Remove selected pages from a PDF.', 'deletepages']
  ]},
  { title: 'More tools', icon: Sparkles, items: [
    ['QR Code Generator', 'Create a QR code from text or a URL.', 'qr'],
    ['Favicon Generator', 'Create a downloadable favicon from an image.', 'favicon'],
    ['Image Size Checker', 'Inspect image dimensions and file size.', 'sizecheck'],
    ['Color Picker', 'Choose a color and copy its HEX value.', 'color'],
    ['Word Counter', 'Count words, characters and lines.', 'words']
  ]}
]

const allTools = toolGroups.flatMap(g => g.items)
const imageAccept = 'image/png,image/jpeg,image/webp'
const pdfAccept = 'application/pdf'

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function safeName(name, ext) {
  return `${name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').slice(0, 60) || 'convertir-file'}.${ext}`
}
function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened.')) }
    img.src = url
  })
}
function downloadCanvas(canvas, type, quality, filename) {
  canvas.toBlob(blob => {
    if (!blob) return alert('Could not create this image. Try another format or file.')
    saveBlob(blob, filename)
  }, type, quality)
}
function parseRanges(value, max) {
  const set = new Set()
  for (const part of value.split(',')) {
    const p = part.trim()
    if (!p) continue
    if (p.includes('-')) {
      const [a,b] = p.split('-').map(Number)
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > max) throw new Error(`Use page ranges between 1 and ${max}.`)
      for (let i=a;i<=b;i++) set.add(i-1)
    } else {
      const n = Number(p)
      if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`Use page numbers between 1 and ${max}.`)
      set.add(n-1)
    }
  }
  return [...set].sort((a,b)=>a-b)
}

function App() {
  const [dark, setDark] = useState(true)
  const [active, setActive] = useState(null)
  const [query, setQuery] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(null)
  const [files, setFiles] = useState([])
  const [quality, setQuality] = useState(82)
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [angle, setAngle] = useState(90)
  const [flip, setFlip] = useState('horizontal')
  const [ranges, setRanges] = useState('1')
  const [order, setOrder] = useState('')
  const [qrText, setQrText] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [color, setColor] = useState('#7357ff')
  const [wordText, setWordText] = useState('')
  const [imageInfo, setImageInfo] = useState(null)
  const inputRef = useRef(null)
  const multiRef = useRef(null)

  const filtered = useMemo(() => allTools.filter(t => `${t[0]} ${t[1]}`.toLowerCase().includes(query.toLowerCase())), [query])
  const selected = active ? allTools.find(t => t[2] === active) : null
  const showNotice = msg => { setNotice(msg); setTimeout(() => setNotice(''), 4200) }

  function resetTool() {
    setFile(null); setFiles([]); setImageInfo(null); setNotice('')
    if (inputRef.current) inputRef.current.value = ''
    if (multiRef.current) multiRef.current.value = ''
  }
  function chooseTool(id) { resetTool(); setActive(id); window.scrollTo({top:0, behavior:'smooth'}) }
  function setSingle(f) {
    if (!f) return
    const isPdf = ['merge','split','jpgpdf','pdfrotate','reorder','deletepages'].includes(active)
    if (isPdf && f.type !== 'application/pdf' && active !== 'jpgpdf') return showNotice('Please select a PDF file.')
    if (!isPdf && !f.type.startsWith('image/')) return showNotice('Please select an image file.')
    if (f.size > 25 * 1024 * 1024) return showNotice('Please choose a file smaller than 25 MB.')
    setFile(f); setImageInfo(null); setNotice('')
  }
  function onDrop(e) { e.preventDefault(); const f = [...e.dataTransfer.files]; if (active === 'merge' || active === 'jpgpdf') setFiles(f); else setSingle(f[0]) }

  async function runImage() {
    if (!file) return showNotice('Choose an image first.')
    setBusy(true)
    try {
      const img = await readImage(file)
      let w = img.naturalWidth, h = img.naturalHeight
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
      let type = 'image/png', ext = 'png', q = quality/100
      if (active === 'resize' || active === 'crop') {
        const targetW = Math.max(1, Number(width) || w), targetH = Math.max(1, Number(height) || h)
        canvas.width = targetW; canvas.height = targetH
        if (active === 'crop') {
          const scale = Math.max(targetW/w, targetH/h)
          const sw = targetW/scale, sh = targetH/scale
          ctx.drawImage(img, (w-sw)/2, (h-sh)/2, sw, sh, 0, 0, targetW, targetH)
        } else ctx.drawImage(img, 0, 0, targetW, targetH)
      } else if (active === 'rotate') {
        const rad = angle * Math.PI/180, swap = angle % 180 !== 0
        canvas.width = swap ? h : w; canvas.height = swap ? w : h
        ctx.translate(canvas.width/2, canvas.height/2); ctx.rotate(rad); ctx.drawImage(img, -w/2, -h/2)
      } else if (active === 'flip') {
        canvas.width=w; canvas.height=h; ctx.translate(flip==='horizontal'?w:0, flip==='vertical'?h:0)
        ctx.scale(flip==='horizontal'?-1:1, flip==='vertical'?-1:1); ctx.drawImage(img,0,0)
      } else {
        canvas.width=w; canvas.height=h
        if (['pngjpg','jpgpng','webpjpg','jpgwebp'].includes(active)) {
          const target = document.querySelector('[data-format]')?.value
          type = target || 'image/jpeg'
        } else type='image/jpeg'
        ext = type.split('/')[1] === 'jpeg' ? 'jpg' : type.split('/')[1]
        ctx.fillStyle = type==='image/jpeg' ? '#ffffff' : 'transparent'
        if (type==='image/jpeg') ctx.fillRect(0,0,w,h)
        ctx.drawImage(img,0,0)
      }
      if (active === 'compress') { type='image/jpeg'; ext='jpg'; ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h); ctx.drawImage(img,0,0) }
      if (active === 'resize' || active === 'crop') { type=file.type==='image/webp'?'image/webp':file.type==='image/jpeg'?'image/jpeg':'image/png'; ext=type.split('/')[1].replace('jpeg','jpg') }
      if (active === 'rotate' || active === 'flip') { type=file.type==='image/jpeg'?'image/jpeg':file.type==='image/webp'?'image/webp':'image/png'; ext=type.split('/')[1].replace('jpeg','jpg') }
      downloadCanvas(canvas, type, q, safeName(file.name, ext))
      showNotice('Your converted image is ready to download.')
    } catch (e) { showNotice(e.message || 'Image processing failed.') }
    finally { setBusy(false) }
  }

  async function runPdf() {
    setBusy(true)
    try {
      if (active === 'merge') {
        const selectedFiles = files.filter(f=>f.type==='application/pdf')
        if (selectedFiles.length < 2) throw new Error('Choose at least two PDF files.')
        const out = await PDFDocument.create()
        for (const f of selectedFiles) {
          const doc = await PDFDocument.load(await f.arrayBuffer())
          const pages = await out.copyPages(doc, doc.getPageIndices())
          pages.forEach(p=>out.addPage(p))
        }
        saveBlob(new Blob([await out.save()],{type:'application/pdf'}),'convertir-merged.pdf')
      } else if (active === 'jpgpdf') {
        const imgs = files.filter(f=>f.type.startsWith('image/'))
        if (!imgs.length) throw new Error('Choose one or more JPG/PNG images.')
        const out = await PDFDocument.create()
        for (const f of imgs) {
          const bytes = await f.arrayBuffer()
          const image = f.type==='image/png' ? await out.embedPng(bytes) : await out.embedJpg(bytes)
          const page = out.addPage([image.width, image.height])
          page.drawImage(image,{x:0,y:0,width:image.width,height:image.height})
        }
        saveBlob(new Blob([await out.save()],{type:'application/pdf'}),'convertir-images.pdf')
      } else {
        if (!file) throw new Error('Choose a PDF first.')
        const doc = await PDFDocument.load(await file.arrayBuffer())
        const count = doc.getPageCount()
        if (active === 'split') {
          const indexes = parseRanges(ranges,count)
          if (!indexes.length) throw new Error('Enter the pages to extract, e.g. 1-3,5.')
          const out = await PDFDocument.create()
          const pages = await out.copyPages(doc,indexes); pages.forEach(p=>out.addPage(p))
          saveBlob(new Blob([await out.save()],{type:'application/pdf'}),'convertir-split.pdf')
        } else if (active === 'deletepages') {
          const indexes = parseRanges(ranges,count)
          if (!indexes.length || indexes.length===count) throw new Error('Choose pages to remove. At least one page must remain.')
          indexes.sort((a,b)=>b-a).forEach(i=>doc.removePage(i))
          saveBlob(new Blob([await doc.save()],{type:'application/pdf'}),'convertir-pages-removed.pdf')
        } else if (active === 'pdfrotate') {
          doc.getPages().forEach(p=>p.setRotation(degrees((p.getRotation().angle + Number(angle))%360)))
          saveBlob(new Blob([await doc.save()],{type:'application/pdf'}),'convertir-rotated.pdf')
        } else if (active === 'reorder') {
          const nums = order.split(',').map(v=>Number(v.trim())-1)
          if (nums.length!==count || nums.some(n=>!Number.isInteger(n)||n<0||n>=count) || new Set(nums).size!==count) throw new Error(`Enter every page number once, separated by commas (1 to ${count}).`)
          const out=await PDFDocument.create(), pages=await out.copyPages(doc,nums); pages.forEach(p=>out.addPage(p))
          saveBlob(new Blob([await out.save()],{type:'application/pdf'}),'convertir-reordered.pdf')
        }
      }
      showNotice('Your PDF is ready to download.')
    } catch(e) { showNotice(e.message || 'PDF processing failed. The file may be encrypted or unsupported.') }
    finally { setBusy(false) }
  }

  async function generateQr() {
    if (!qrText.trim()) return showNotice('Enter text or a URL first.')
    try { setQrUrl(await QRCode.toDataURL(qrText,{width:320,margin:2,color:{dark:'#111827',light:'#ffffff'}})) }
    catch { showNotice('Could not generate the QR code.') }
  }
  async function generateFavicon() {
    if (!file) return showNotice('Choose an image first.')
    try {
      const img=await readImage(file), c=document.createElement('canvas'), ctx=c.getContext('2d')
      c.width=64;c.height=64;ctx.drawImage(img,0,0,64,64)
      c.toBlob(b=>b&&saveBlob(b,'convertir-favicon.png'),'image/png')
      showNotice('Favicon generated.')
    } catch(e) { showNotice(e.message) }
  }
  async function inspectImage() {
    if (!file) return showNotice('Choose an image first.')
    const img=await readImage(file)
    setImageInfo({width:img.naturalWidth,height:img.naturalHeight,size:(file.size/1024).toFixed(1),type:file.type})
  }

  const pdfTool = ['merge','split','jpgpdf','pdfrotate','reorder','deletepages'].includes(active)
  const multiTool = active === 'merge' || active === 'jpgpdf'
  const needsImage = ['pngjpg','jpgpng','webpjpg','jpgwebp','compress','resize','crop','rotate','flip','favicon','sizecheck'].includes(active)
  const accept = active === 'merge' ? pdfAccept : active === 'jpgpdf' ? imageAccept : pdfTool ? pdfAccept : imageAccept
  const title = selected?.[0] || 'Choose a tool'
  const desc = selected?.[1] || 'Convert, resize and manage files in your browser.'

  return <div className={dark?'app dark':'app light'}>
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setActive(null);resetTool()}}>
        <span className="brand-mark">C</span><span>convertir</span><span className="brand-dot">.</span>
      </a>
      <nav className={mobileMenu?'nav open':'nav'}>
        <a href="#home" onClick={()=>setActive(null)}>Home</a>
        <a href="#image-tools">Image Tools</a><a href="#pdf-tools">PDF Tools</a>
        <a href="/about.html">About</a><a href="/guides.html">Guides</a><a href="/faq.html">FAQ</a><a href="/contact.html">Contact</a>
      </nav>
      <div className="top-actions">
        <button className="icon-btn" aria-label="Toggle theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        <button className="menu-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu"><Menu/></button>
        <a className="header-cta" href="#tools">Explore tools <ArrowDownToLine size={16}/></a>
      </div>
    </header>

    {!active ? <>
      <main id="home">
        <section className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse"></span> SIMPLE FILE TOOLS. MORE CONTROL.</div>
            <h1>Everything you need<br/>to <span className="gradient-text">convert files.</span></h1>
            <p className="hero-sub">A clean workspace for your images and PDFs. Convert, resize and organize files with tools that run right in your browser.</p>
            <div className="hero-search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search 20+ file tools..." aria-label="Search tools"/><kbd>⌘ K</kbd></div>
            <div className="hero-points"><span><ShieldCheck size={16}/> Browser-based processing</span><span><Zap size={16}/> Simple workflow</span></div>
          </div>
          <div className="hero-visual">
            <div className="orb orb-one"></div><div className="orb orb-two"></div>
            <div className="floating-card card-top"><span className="file-icon purple"><FileImage/></span><div><b>image-final.webp</b><small>Ready to convert</small></div><Check className="check" size={18}/></div>
            <div className="convert-card">
              <div className="convert-card-head"><span>QUICK CONVERT</span><span className="live-dot">● LIVE</span></div>
              <div className="file-row"><span className="file-icon blue"><FileImage/></span><div><b>your-image.png</b><small>PNG · 2.4 MB</small></div><span className="file-tag">SOURCE</span></div>
              <div className="convert-arrow"><span></span><ArrowDownToLine size={18}/><span></span></div>
              <div className="file-row"><span className="file-icon green"><FileImage/></span><div><b>your-image.jpg</b><small>JPG · Optimized</small></div><span className="done-tag"><Check size={13}/> DONE</span></div>
              <div className="progress"><span></span></div>
              <div className="convert-foot"><LockKeyhole size={14}/> Processed locally in your browser</div>
            </div>
            <div className="floating-card card-bottom"><span className="mini-spark"><Sparkles size={18}/></span><div><b>Ready in moments</b><small>No account needed</small></div></div>
          </div>
        </section>

        <section className="trust-strip wrap">
          <div><ShieldCheck/><span><b>Privacy first</b><small>Local processing for supported tools</small></span></div>
          <div><Zap/><span><b>Quick workflow</b><small>Simple steps, clear results</small></span></div>
          <div><Files/><span><b>Useful tools</b><small>Images, PDFs and more</small></span></div>
        </section>

        <section className="section wrap" id="tools">
          <div className="section-heading"><div><div className="eyebrow">FIND YOUR TOOL</div><h2>{query ? 'Search results' : 'Tools for your everyday files'}</h2><p>Choose a tool and get started in just a few steps.</p></div><span className="tool-count">{filtered.length} tools</span></div>
          {query ? <div className="tool-grid">{filtered.map(t=><ToolCard key={t[2]} item={t} onClick={()=>chooseTool(t[2])}/>)}</div> :
          toolGroups.map((g,i)=><div className="tool-group" id={i===0?'image-tools':i===1?'pdf-tools':'more-tools'} key={g.title}>
            <div className="group-heading"><span className="group-icon"><g.icon size={19}/></span><h3>{g.title}</h3><span className="group-line"></span></div>
            <div className="tool-grid">{g.items.map(t=><ToolCard key={t[2]} item={t} onClick={()=>chooseTool(t[2])}/>)}</div>
          </div>)}
        </section>

        <section className="how-section" id="about"><div className="wrap">
          <div className="section-heading centered"><div className="eyebrow">NO COMPLEXITY</div><h2>Three steps. That's it.</h2><p>Get from source file to finished result without a complicated workflow.</p></div>
          <div className="steps-grid"><Step n="01" title="Choose a tool" text="Pick the image or PDF tool that matches what you need." icon={<Search/>}/><Step n="02" title="Add your file" text="Select a file from your device and adjust the available settings." icon={<UploadCloud/>}/><Step n="03" title="Download result" text="Process it in your browser and save the finished file." icon={<ArrowDownToLine/>}/></div>
        </div></section>
        <section className="privacy-section wrap"><div className="privacy-icon"><ShieldCheck size={30}/></div><div><div className="eyebrow">YOUR FILES STAY YOURS</div><h2>Privacy is part of the process.</h2><p>Supported conversions run locally in your browser. Convertir does not send those files to a Convertir server. Your files are not added to a Convertir account or database.</p></div><div className="privacy-pill"><LockKeyhole size={15}/> Local-first tools</div></section>
        <section className="faq-section wrap"><div className="section-heading centered"><div className="eyebrow">GOOD TO KNOW</div><h2>Frequently asked questions</h2></div><div className="faq-grid"><Faq q="Are my files uploaded?" a="The tools in this version process files in your browser. They are not uploaded to a Convertir server. This may change only if a future feature clearly explains that it needs server processing."/><Faq q="Do I need an account?" a="No account is required. Choose a tool, add your file, process it and download the result."/><Faq q="Are there file-size limits?" a="This starter limits individual uploads to 25 MB. Very large files may still be limited by your device's available memory."/><Faq q="Will every PDF work?" a="Most ordinary PDFs should work. Encrypted, malformed or unusually complex PDFs may not be supported." /></div></section>
      </main>
    </> : <main className="tool-workspace wrap">
      <button className="back-link" onClick={()=>{setActive(null);resetTool()}}>← Back to all tools</button>
      <div className="workspace-heading"><div className="eyebrow">CONVERTIR TOOLKIT</div><h1>{title}</h1><p>{desc}</p></div>
      <div className="workspace-grid">
        <section className="upload-panel">
          {multiTool ? <>
            <div className="panel-label"><Files size={17}/> Add your files</div>
            <div className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={onDrop} onClick={()=>multiRef.current?.click()}><UploadCloud size={34}/><b>Drop files here or browse</b><span>{active==='merge'?'Choose at least 2 PDF files':'Choose JPG, PNG or WEBP images'}</span><small>Maximum 25 MB per file</small></div>
            <input ref={multiRef} hidden type="file" multiple accept={accept} onChange={e=>setFiles([...e.target.files])}/>
            {files.length>0&&<div className="file-list">{files.map((f,i)=><div className="file-list-item" key={`${f.name}-${i}`}><FileText size={17}/><span>{f.name}</span><small>{(f.size/1024/1024).toFixed(2)} MB</small><button onClick={()=>setFiles(files.filter((_,j)=>j!==i))} aria-label="Remove file"><X size={15}/></button></div>)}</div>}
          </> : needsImage || pdfTool ? <>
            <div className="panel-label"><UploadCloud size={17}/> Upload your file</div>
            <div className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={onDrop} onClick={()=>inputRef.current?.click()}><UploadCloud size={34}/><b>Drop your file here or browse</b><span>{pdfTool?'PDF files':'PNG, JPG or WEBP images'}</span><small>Maximum 25 MB</small></div>
            <input ref={inputRef} hidden type="file" accept={accept} onChange={e=>setSingle(e.target.files?.[0])}/>
            {file&&<div className="selected-file"><div className="selected-file-icon">{pdfTool?<FileText/>:<FileImage/>}</div><div><b>{file.name}</b><small>{(file.size/1024/1024).toFixed(2)} MB · {file.type||'File'}</small></div><button className="icon-btn" onClick={resetTool}><X size={17}/></button></div>}
          </> : null}

          {['pngjpg','jpgpng','webpjpg','jpgwebp'].includes(active)&&<div className="settings"><label>Output format<select data-format defaultValue={active==='pngjpg'||active==='webpjpg'?'image/jpeg':active==='jpgwebp'?'image/webp':'image/png'}><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WEBP</option></select></label></div>}
          {active==='compress'&&<div className="settings"><label>Image quality <b>{quality}%</b><input type="range" min="20" max="100" value={quality} onChange={e=>setQuality(Number(e.target.value))}/><small>Lower quality usually creates a smaller file.</small></label></div>}
          {(active==='resize'||active==='crop')&&<div className="settings two-cols"><label>Width (px)<input type="number" min="1" max="12000" placeholder="e.g. 1200" value={width} onChange={e=>setWidth(e.target.value)}/></label><label>Height (px)<input type="number" min="1" max="12000" placeholder="e.g. 800" value={height} onChange={e=>setHeight(e.target.value)}/></label></div>}
          {(active==='rotate'||active==='pdfrotate')&&<div className="settings"><label>Rotation<select value={angle} onChange={e=>setAngle(Number(e.target.value))}><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></label></div>}
          {active==='flip'&&<div className="settings"><label>Flip direction<select value={flip} onChange={e=>setFlip(e.target.value)}><option value="horizontal">Horizontal</option><option value="vertical">Vertical</option></select></label></div>}
          {(active==='split'||active==='deletepages')&&<div className="settings"><label>{active==='split'?'Pages to extract':'Pages to delete'}<input value={ranges} onChange={e=>setRanges(e.target.value)} placeholder="e.g. 1-3,5"/></label><small>Use commas and ranges, for example 1-3,5.</small></div>}
          {active==='reorder'&&<div className="settings"><label>New page order<input value={order} onChange={e=>setOrder(e.target.value)} placeholder="e.g. 3,1,2"/></label><small>Enter every page number once, in the order you want.</small></div>}
          {active==='sizecheck'&&<button className="primary-btn" onClick={inspectImage}>Check image details <Ruler size={17}/></button>}
          {active==='favicon'&&<button className="primary-btn" onClick={generateFavicon}>Generate favicon <Sparkles size={17}/></button>}
          {pdfTool&&<button className="primary-btn" disabled={busy} onClick={runPdf}>{busy?'Processing...':'Process PDF'} <ArrowDownToLine size={17}/></button>}
          {needsImage&&active!=='sizecheck'&&active!=='favicon'&&<button className="primary-btn" disabled={busy} onClick={runImage}>{busy?'Processing...':'Convert & download'} <ArrowDownToLine size={17}/></button>}
          {imageInfo&&<div className="info-result"><b>Image details</b><span>{imageInfo.width} × {imageInfo.height} px</span><span>{imageInfo.size} KB · {imageInfo.type}</span></div>}
          <button className="reset-btn" onClick={resetTool}>Reset selection</button>
        </section>

        <aside className="tips-panel"><div className="tips-art"><div className="tips-orbit"></div><div className="tips-file"><FileImage size={38}/></div></div><h3>Simple. Secure. In your browser.</h3><p>Your selected file is processed on this device for the supported tools in this version.</p><div className="tip-row"><ShieldCheck/><span><b>No Convertir upload</b><small>Files are not sent to our server.</small></span></div><div className="tip-row"><Zap/><span><b>Quick workflow</b><small>Process and download in one place.</small></span></div><div className="tip-row"><LockKeyhole/><span><b>Temporary handling</b><small>Clear the selection when you're done.</small></span></div></aside>
      </div>
    </main>}

    {active==='qr'&&<div className="utility-modal wrap"><div className="utility-card"><h2>QR Code Generator</h2><p>Enter text or a URL to create a QR code.</p><textarea value={qrText} onChange={e=>setQrText(e.target.value)} placeholder="https://example.com"/><button className="primary-btn" onClick={generateQr}>Generate QR code <QrCode size={17}/></button>{qrUrl&&<div className="qr-result"><img src={qrUrl} alt="Generated QR code"/><button className="secondary-btn" onClick={()=>{const a=document.createElement('a');a.href=qrUrl;a.download='convertir-qr.png';a.click()}}>Download QR code</button></div>}</div></div>}
    {active==='color'&&<div className="utility-modal wrap"><div className="utility-card"><h2>Color Picker</h2><p>Select a color and copy its HEX value.</p><input className="color-input" type="color" value={color} onChange={e=>setColor(e.target.value)}/><div className="color-value"><b>{color.toUpperCase()}</b><button className="secondary-btn" onClick={()=>navigator.clipboard?.writeText(color.toUpperCase())}>Copy HEX</button></div></div></div>}
    {active==='words'&&<div className="utility-modal wrap"><div className="utility-card"><h2>Word Counter</h2><p>Paste or type your text below.</p><textarea value={wordText} onChange={e=>setWordText(e.target.value)} placeholder="Start typing or paste your text..."/><div className="stats-grid"><Stat label="Words" value={wordText.trim()?wordText.trim().split(/\s+/).length:0}/><Stat label="Characters" value={wordText.length}/><Stat label="No spaces" value={wordText.replace(/\s/g,'').length}/><Stat label="Lines" value={wordText?wordText.split(/\r\n|\r|\n/).length:0}/></div></div></div>}
    {active==='sizecheck'&&<div className="utility-modal wrap"><div className="utility-card"><h2>Image Size Checker</h2><p>Choose an image in the upload panel and select Check image details.</p></div></div>}
    {notice&&<div className="toast"><Check size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
    <footer id="contact"><div className="footer-main wrap"><div className="footer-brand"><a className="brand" href="#"><span className="brand-mark">C</span><span>convertir</span><span className="brand-dot">.</span></a><p>Your Files. Your Format. One Click.</p></div><div><b>Explore</b><a href="#image-tools">Image tools</a><a href="#pdf-tools">PDF tools</a><a href="/about.html">About Convertir</a></div><div><b>Information</b><a href="/contact.html">Contact</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/terms.html">Terms and Conditions</a><a href="/faq.html">FAQ</a><a href="/guides.html">Conversion Guides</a></div><div><b>Built around privacy</b><p className="footer-note"><LockKeyhole size={14}/> Supported tools process files locally in your browser.</p></div></div><div className="footer-bottom wrap"><span>© {new Date().getFullYear()} Convertir. All rights reserved.</span><span>Independent file tools · Not affiliated with other converter brands.</span></div></footer>
  </div>
}

function ToolCard({item,onClick}) {
  const icons = {image:FileImage,compress:Minimize2,resize:Maximize2,crop:Crop,rotate:RotateCw,flip:FlipHorizontal,merge:Files,split:Scissors,jpgpdf:FilePlus2,pdfrotate:RotateCw,reorder:ArrowLeftRight,deletepages:Trash2,qr:QrCode,favicon:Sparkles,sizecheck:Ruler,color:Palette,words:Type}
  const Icon=icons[item[2]]||FileText
  return <button className="tool-card" onClick={onClick}><span className="tool-icon"><Icon size={20}/></span><span className="tool-card-text"><b>{item[0]}</b><small>{item[1]}</small></span><span className="tool-arrow">↗</span></button>
}
function Step({n,title,text,icon}){return <div className="step-card"><div className="step-top"><span>{n}</span><i>{icon}</i></div><h3>{title}</h3><p>{text}</p></div>}
function Faq({q,a}){return <details className="faq-item"><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>}
function Stat({label,value}){return <div className="stat"><small>{label}</small><b>{value}</b></div>}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>)
