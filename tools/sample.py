import re, json, sys, glob, math
def parse(d):
    toks=re.findall(r'[MmCcSsLl]|-?\d*\.?\d+(?:e-?\d+)?',d)
    i=0;cmd=None;cur=(0,0);start=None;segs=[];lastc=None
    def num():
        nonlocal i; v=float(toks[i]); i+=1; return v
    while i<len(toks):
        t=toks[i]
        if re.match(r'[A-Za-z]',t): cmd=t;i+=1;continue
        if cmd in 'Mm':
            x,y=num(),num()
            if cmd=='m': x+=cur[0];y+=cur[1]
            cur=(x,y);lastc=None;cmd='l' if cmd=='m' else 'L'
        elif cmd in 'Cc':
            p=[num() for _ in range(6)]
            if cmd=='c': p=[p[k]+cur[k%2] for k in range(6)]
            segs.append((cur,(p[0],p[1]),(p[2],p[3]),(p[4],p[5])));lastc=(p[2],p[3]);cur=(p[4],p[5])
        elif cmd in 'Ss':
            p=[num() for _ in range(4)]
            if cmd=='s': p=[p[k]+cur[k%2] for k in range(4)]
            c1=(2*cur[0]-lastc[0],2*cur[1]-lastc[1]) if lastc else cur
            segs.append((cur,c1,(p[0],p[1]),(p[2],p[3])));lastc=(p[0],p[1]);cur=(p[2],p[3])
        elif cmd in 'Ll':
            x,y=num(),num()
            if cmd=='l': x+=cur[0];y+=cur[1]
            segs.append((cur,cur,(x,y),(x,y)));lastc=None;cur=(x,y)
    return segs
def bez(s,t):
    a,b,c,d=s;u=1-t
    return tuple(u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k] for k in range(2))
out={}
ORDER='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'
for ch in ORDER:
    f=sys.argv[1]+'/%05x.svg'%ord(ch)
    ds=re.findall(r'<path [^>]*d="([^"]*)"',open(f).read())
    strokes=[]
    for d in ds:
        pts=[]
        for s in parse(d):
            for k in range(40): pts.append(bez(s,k/40))
        pts.append(parse(d)[-1][3])
        strokes.append({"d":d,"p":[[round(x,1),round(y,1)] for x,y in pts]})
    out[ch]=strokes
json.dump(out,open('strokes.json','w'),ensure_ascii=False)
print({k:[len(s['p']) for s in v] for k,v in out.items()})
