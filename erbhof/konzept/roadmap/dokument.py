import sys,re,copy
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
q,z=sys.argv[1:3]; d=Document(q); TITEL=next(p.text for p in d.paragraphs if p.style.name=='Heading 1'); ST={s.name:s for s in d.styles}; ROT=RGBColor(0x6b,0x1d,0x3a)
def schrift(st,name,gr=None,farbe=None,fett=None):
    f=st.font; f.name=name; rp=st.element.get_or_add_rPr(); rf=rp.find(qn('w:rFonts'))
    for a in ('w:asciiTheme','w:hAnsiTheme','w:eastAsiaTheme','w:cstheme'):
        if rf is not None and rf.get(qn(a)): del rf.attrib[qn(a)]
    for a in ('w:ascii','w:hAnsi','w:cs','w:eastAsia'): rf.set(qn(a),name)
    if gr: f.size=Pt(gr)
    if farbe is not None: f.color.rgb=farbe
    if fett is not None: f.bold=fett
for n in ('Normal','Body Text','First Paragraph','Compact'):
    if n in [s.name for s in d.styles]:
        schrift(ST[n],'Calibri',10.5); pf=ST[n].paragraph_format; pf.line_spacing=1.12; pf.space_after=Pt(6 if n!='Compact' else 3); pf.space_before=Pt(0)
schrift(ST['Heading 1'],'Georgia',24,ROT,False); ST['Heading 1'].paragraph_format.space_after=Pt(4)
schrift(ST['Heading 2'],'Georgia',15.5,ROT,False); pf=ST['Heading 2'].paragraph_format; pf.space_before=Pt(18); pf.space_after=Pt(5); pf.keep_with_next=True
schrift(ST['Heading 3'],'Georgia',12.5,ROT,False); pf=ST['Heading 3'].paragraph_format; pf.space_before=Pt(13); pf.space_after=Pt(3); pf.keep_with_next=True
for s in d.sections: s.page_width=Cm(21); s.page_height=Cm(29.7); s.left_margin=s.right_margin=Cm(2.2); s.top_margin=Cm(2.1); s.bottom_margin=Cm(2)
B=16.6
# Fußzeile
fp=d.sections[0].footer.paragraphs[0]; fp.alignment=WD_ALIGN_PARAGRAPH.RIGHT
def feld(p,code):
    r=OxmlElement('w:fldSimple'); r.set(qn('w:instr'),code); rr=OxmlElement('w:r'); t=OxmlElement('w:t'); t.text='1'; rr.append(t); r.append(rr); p._p.append(r)
r=fp.add_run(TITEL+', 25.12.2026      '); feld(fp,'PAGE'); fp.add_run(' / '); feld(fp,'NUMPAGES')
for r in fp.runs: r.font.size=Pt(8.5)
def schatten(c,f):
    tp=c._tc.get_or_add_tcPr(); sh=OxmlElement('w:shd'); sh.set(qn('w:val'),'clear'); sh.set(qn('w:color'),'auto'); sh.set(qn('w:fill'),f); tp.append(sh)
for t in d.tables:
    n=len(t.columns); tx=[[c.text for c in r.cells] for r in t.rows]
    mind=[max((max((len(w) for w in re.split(r'[\s-]+',r[i])),default=0)*(.215 if i==0 or k==0 else .19) for k,r in enumerate(tx)),default=0)+.35 for i in range(n)]
    lang=[sum(len(r[i]) for r in tx)/len(tx) for i in range(n)]
    g=[min(60,lang[i]**.75*2.2)+2 for i in range(n)]; su=sum(g); br=[max(mind[i],B*g[i]/su) for i in range(n)]; frei=B-sum(mind); ub=[br[i]-mind[i] for i in range(n)]; su=sum(ub) or 1; br=[mind[i]+frei*ub[i]/su for i in range(n)]
    tp=t._tbl.tblPr
    for x in list(tp):
        if x.tag in (qn('w:tblW'),qn('w:tblLayout'),qn('w:tblBorders'),qn('w:tblCellMar'),qn('w:tblStyle')): tp.remove(x)
    def el(tag,**k):
        e=OxmlElement(tag)
        for a,v in k.items(): e.set(qn('w:'+a),str(v))
        return e
    tp.append(el('w:tblW',w=int(B*567),type='dxa')); bo=el('w:tblBorders')
    for k in ('top','bottom','insideH'): bo.append(el('w:'+k,val='single',sz=4,space=0,color='D9CBB8'))
    tp.append(bo); tp.append(el('w:tblLayout',type='fixed')); m=el('w:tblCellMar')
    for k,v in (('top',50),('left',80),('bottom',50),('right',80)): m.append(el('w:'+k,w=v,type='dxa'))
    tp.append(m)
    for i,gc in enumerate(t._tbl.tblGrid.findall(qn('w:gridCol'))): gc.set(qn('w:w'),str(int(br[i]*567)))
    for ri,r in enumerate(t.rows):
        trp=r._tr.get_or_add_trPr(); trp.append(el('w:cantSplit'))
        if ri==0 and trp.find(qn('w:tblHeader')) is None: trp.append(el('w:tblHeader'))
        for i,c in enumerate(r.cells):
            c.width=Cm(br[i])
            if ri==0: schatten(c,'F3E9D8')
            for p in c.paragraphs:
                p.paragraph_format.space_after=Pt(0); p.paragraph_format.space_before=Pt(0); p.paragraph_format.line_spacing=1.05; p.alignment=WD_ALIGN_PARAGRAPH.LEFT
                if ri<=1 or len(t.rows)<10 and ri<len(t.rows)-1: p.paragraph_format.keep_with_next=True
                for x in p._p.iter(qn('w:r')):
                    rp=x.find(qn('w:rPr'))
                    if rp is None: rp=OxmlElement('w:rPr'); x.insert(0,rp)
                    sz=OxmlElement('w:sz'); sz.set(qn('w:val'),'19'); rp.append(sz)
                    if ri==0 or i==0 and n>1 and not any(a.tag==qn('w:hyperlink') for a in p._p):
                        b=OxmlElement('w:b'); rp.insert(0,b)
    nx=t._tbl.getnext()
    if nx is not None and nx.tag==qn('w:p'):
        from docx.text.paragraph import Paragraph
        p=Paragraph(nx,d)
        if not p.style.name.startswith('Heading'): p.paragraph_format.space_before=Pt(8)
for t in d.tables:
    v=t._tbl.getprevious()
    if v is not None and v.tag==qn('w:p'):
        from docx.text.paragraph import Paragraph
        Paragraph(v,d).paragraph_format.keep_with_next=True
liste=False
for p in d.paragraphs:
    il=p._p.pPr is not None and p._p.pPr.numPr is not None
    if liste and not il and not p.style.name.startswith('Heading'): p.paragraph_format.space_before=Pt(6)
    liste=il
for s in d.inline_shapes:
    for a in ('distT','distB','distL','distR'): s._inline.set(a,'0')
    f=Cm(B)/s.width; s.height=int(s.height*f); s.width=Cm(B)
for p in d.paragraphs:
    if p.style.name in ('Image Caption','Caption'):
        for r in p.runs: r.font.size=Pt(9); r.font.italic=True; r.font.color.rgb=RGBColor(0x6d,0x58,0x62)
        p.paragraph_format.space_after=Pt(10)
    if p.style.name=='Captioned Figure': p.paragraph_format.keep_with_next=True; p.paragraph_format.space_before=Pt(6)
for st in d.styles:
    if st.name=='Hyperlink': st.font.color.rgb=ROT; st.font.underline=True
schritt=False; alle=d.paragraphs
for i,p in enumerate(alle):
    n=p.style.name
    if n.startswith('Heading'): schritt=n=='Heading 2' and bool(re.match(r'\d+\. ',p.text))
    # Ein Schritt bleibt zusammen, sein Bild darf auf die nächste Seite
    elif schritt and i+1<len(alle) and not alle[i+1].style.name.startswith('Heading') and alle[i+1].style.name!='Captioned Figure' and not alle[i+1].text.startswith('Links vor dem Schritt'): p.paragraph_format.keep_with_next=True
    elif i+1<len(alle) and alle[i+1].style.name=='Captioned Figure' and (not schritt or p.text.startswith('Links vor dem Schritt')): p.paragraph_format.keep_with_next=True
    if schritt and p.text=='Fertig, wenn:':
        for r in p.runs: r.font.bold=True
    if schritt and alle[i-1].style.name=='Heading 2':
        for r in p.runs: r.font.color.rgb=RGBColor(0x6d,0x58,0x62)
cp=d.core_properties; cp.title=TITEL; cp.author='Christopher Stoll'; cp.language='de-DE'; cp.comments=''; cp.keywords=''
d.save(z)
