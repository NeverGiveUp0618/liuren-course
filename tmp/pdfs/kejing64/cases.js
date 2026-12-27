const fs=require('fs');require(process.cwd()+'/engine.js');
const defs=[
[1,'戊申','卯','辰','原书实占：寻找遗失的六壬书','通解上册第二章，元首法之后的失物例','卯寅丑'],
[2,'丙戌','申','巳','原书排式示例：重审','通解上册第五章·重审课','申亥寅'],
[3,'壬辰','辰','巳','原书排式示例：知一','通解上册第五章·知一课','戌酉申'],
[4,'丁卯','亥','丑','原书排式示例：涉害','通解上册第五章·涉害课','亥酉未'],
[5,'壬辰','申','巳','原书排式示例：蒿矢','通解上册第五章·遥克课','戌丑辰'],
[6,'戊申','辰','卯','原书排式示例：阳日昴星','通解上册第五章·昴星课','戌酉午'],
[8,'甲寅','丑','辰','原书排式示例：八专','通解上册第五章·八专课','丑亥亥'],
[9,'癸丑','午','午','原书排式示例：伏吟','通解上册第五章·伏吟课','丑戌未'],
[10,'庚戌','申','寅','原书排式示例：返吟','通解上册第五章·返吟课','寅申寅'],
[19,'甲子','子','卯','原书排式示例：午卯子轩盖组合','通解上册第五章·元首课／轩盖课','午卯子'],
[23,'丙戌','亥','申','原书排式示例：三传递生日','通解上册第五章·亨通课','申亥寅']
];
const cases=defs.map(([n,day,yj,h,title,src,expect])=>{const pan=LiurenEngine.qike(day,yj,h);if(pan.chuan.join('')!==expect)throw Error(n+' mismatch');return {n,day,yj,h,title,src,pan,hasFeedback:n===1};});
fs.writeFileSync('tmp/pdfs/kejing64/verified_cases.json',JSON.stringify(cases,null,2));console.log('11 structured examples verified; one source-reported real case');
