/* The same shot score drives Blender and this unrendered WebGL rehearsal. */
(() => {
  const score = window.SHOT;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const rad = Math.PI / 180;
  function sample(rows, frame, logColumn) {
    let i = rows.findIndex((r, j) => j > 0 && r[0] >= frame) - 1;
    if (i < 0) i = rows.length - 2;
    const span = rows[i + 1][0] - rows[i][0];
    const t = clamp((frame - rows[i][0]) / span, 0, 1);
    return rows[i].slice(1).map((_, k) => {
      const col = k + 1;
      const at = j => col === logColumn ? Math.log(rows[j][col]) : rows[j][col];
      function tangent(j) {
        if (!j || j === rows.length - 1) return 0;
        const l = (at(j) - at(j - 1)) / (rows[j][0] - rows[j - 1][0]);
        const r = (at(j + 1) - at(j)) / (rows[j + 1][0] - rows[j][0]);
        return l * r > 0 ? 2 * l * r / (l + r) : 0;
      }
      const z = (2*t**3-3*t*t+1)*at(i) + (t**3-2*t*t+t)*span*tangent(i)
              + (-2*t**3+3*t*t)*at(i+1) + (t**3-t*t)*span*tangent(i+1);
      return col === logColumn ? Math.exp(z) : z;
    });
  }

  const vertex = `
  attribute vec2 a;
  attribute vec4 glyphOrigin, flight;
  attribute vec3 atlasPoint;
  uniform int kind;
  uniform vec3 pos, rot, camera, focus;
  uniform vec2 size, bend, target;
  uniform float angle, aspect, cameraYaw, nearClip, frameNumber;
  varying vec2 uv;
  varying vec3 world, normal;
  vec3 rotateXYZ(vec3 v,vec3 q) {
    vec3 c=cos(q), s=sin(q);
    v=vec3(v.x,c.x*v.y-s.x*v.z,s.x*v.y+c.x*v.z);
    v=vec3(c.y*v.x+s.y*v.z,v.y,-s.y*v.x+c.y*v.z);
    return vec3(c.z*v.x-s.z*v.y,s.z*v.x+c.z*v.y,v.z);
  }
  float curl(float x,float v) {
    return bend.x*(.85*x*x+.42*sin(2.6*v+.75*x))+bend.y*(x*v+.45*sin(3.3*x-1.6*v));
  }
  void main() {
    uv=a;
    vec2 xy=(a-.5)*size;
    vec3 p=vec3(xy,0.);
    normal=vec3(0.,0.,1.);
    if(kind==1){
      float v=a.y*2.-1.;
      p.z=curl(xy.x,v);
      float dx=(curl(xy.x+.001,v)-p.z)*1000.;
      float dy=(curl(xy.x,v+.001)-p.z)*1000.*2./size.y;
      normal=rotateXYZ(normalize(vec3(-dx,-dy,1.)),rot);
    }
    world=pos+rotateXYZ(p,rot);
    if(kind==2){
      float t=clamp((frameNumber-flight.x)/(flight.y-flight.x),0.,1.);
      t*=t;
      vec2 start=glyphOrigin.xy;
      vec3 g=vec3(start+vec2((start.x-target.x)*.36+atlasPoint.z,(start.y-target.y)*.34)*t,.01248+flight.w*t);
      float spin=flight.z*t;
      vec3 offset=rotateXYZ(vec3(a*glyphOrigin.z,0.),vec3(spin*.63,spin,glyphOrigin.w+spin*.38));
      g+=offset;
      world=vec3(-g.y,g.x,g.z);
      uv=atlasPoint.xy;
    }
    vec3 d=world-camera;
    d.xy=vec2(cos(cameraYaw)*d.x+sin(cameraYaw)*d.y,-sin(cameraYaw)*d.x+cos(cameraYaw)*d.y);
    float c=cos(angle),s=sin(angle);
    vec3 view=vec3(d.x,c*d.y+s*d.z,-s*d.y+c*d.z);
    gl_Position=vec4(view.x*2.5,view.y*2.5*aspect,-(40.+nearClip)/(40.-nearClip)*view.z-80.*nearClip/(40.-nearClip),-view.z);
  }`;
  const fragment = `
  precision highp float;
  precision highp int;
  uniform int kind;
  uniform sampler2D art;
  uniform sampler2D fiberArt;
  uniform float fiberReveal;
  uniform vec2 target;
  uniform vec3 sheetPos;
  uniform float yaw, airy;
  varying vec2 uv;
  varying vec3 world,normal;
  void main(){
    if(kind==0){
      float h=sheetPos.z;
      vec2 d=world.xy-sheetPos.xy-vec2(.16,-.15)*h;
      float c=cos(yaw),s=sin(yaw);
      d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);
      vec2 outside=max(abs(d)-vec2(.88,1.15),0.);
      float spread=.035+.45*h;
      float nearShadow=exp(-dot(outside,outside)/(spread*spread))*.15/(1.+h*1.9);
      float halo=exp(-dot(d/vec2(1.24,1.56),d/vec2(1.24,1.56)))*.073/(1.+h*.4);
      gl_FragColor=vec4(vec3(.981,.982,.972)-nearShadow-halo,1.);return;
    }
    if(kind==2){
      vec4 ink=texture2D(art,uv);
      if(ink.a<.008)discard;
      gl_FragColor=ink;return;
    }
    vec3 paper=texture2D(art,uv).rgb;
    if(kind==1 && fiberReveal>0.)
      paper*=mix(vec3(1.),texture2D(fiberArt,(vec2(world.y,-world.x)-target)/.0075).rgb,fiberReveal);
    if(kind==1 && !gl_FrontFacing)paper=vec3(.968,.968,.96);
    float light=dot(normalize(normal),normalize(vec3(-.61,.35,.9)));
    float shade=clamp(.82+.221*light,.73,1.00);
    gl_FragColor=vec4(paper*shade,1.);
  }`;

  async function init(canvas) {
    const gl = canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power"});
    if (!gl) throw new Error("WebGL unavailable");
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source); gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u={};
    for (const k of ["kind","pos","rot","camera","size","bend","angle","aspect","art","sheetPos","yaw","cameraYaw","nearClip","frameNumber","fiberArt","fiberReveal","target"]) u[k]=gl.getUniformLocation(program,k);
    const attr=gl.getAttribLocation(program,"a");
    gl.enableVertexAttribArray(attr);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    function mesh(nx,ny){
      const coords=[],indices=[];
      for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)coords.push(x/nx,y/ny);
      for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
        const a=y*(nx+1)+x;
        indices.push(a,a+1,a+nx+2,a,a+nx+2,a+nx+1);
      }
      const vertices=gl.createBuffer(),cells=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cells);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      return {vertices,cells,count:indices.length};
    }
    const pageMesh=mesh(38,48),quad=mesh(1,1);
    function upload(source){
      // Power-of-two storage enables mipmaps for dense text at oblique angles.
      const max=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE));
      const pot=n=>Math.min(max,2**Math.ceil(Math.log2(n)));
      const tile=document.createElement("canvas");
      tile.width=pot(source.width);tile.height=pot(source.height);
      const ctx=tile.getContext("2d");
      ctx.drawImage(source,0,0,tile.width,tile.height);
      const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      const aniso=gl.getExtension("EXT_texture_filter_anisotropic");
      if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      tile.width=tile.height=1;
      return tex;
    }
    async function photo(name){
      const im=new Image();
      im.src=window.LOCAL_ART?.[name] || "assets/"+name;
      await im.decode();
      return upload(im);
    }
    const page=await photo("page.png"), lifted=await photo("lifted.png"), fiber=await photo("fibers.jpg");
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fiber);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    gl.uniform1i(u.fiberArt,1);gl.activeTexture(gl.TEXTURE0);
    const inkCanvas=document.createElement("canvas");
    inkCanvas.width=inkCanvas.height=2048;
    const ctx=inkCanvas.getContext("2d");
    const shapes=Object.entries(score.outlines),cols=Math.ceil(Math.sqrt(shapes.length)),cell=Math.floor(2048/cols);
    const tiles={};
    shapes.forEach(([key,g],i)=>{
      const x=i%cols*cell,y=Math.floor(i/cols)*cell;
      const [l,b,r,t]=g.bounds,sx=cell/(r-l),sy=cell/(t-b);
      ctx.setTransform(sx,0,0,-sy,x-l*sx,y+t*sy);
      ctx.fillStyle=g.color;
      ctx.fill(new Path2D(g.path));
      tiles[key]=[x/2048,1-(y+cell)/2048,cell/2048];
    });
    const inks=upload(inkCanvas);
    const vertices=[];
    for(const g of score.ink){
      const [l,b,r,t]=score.outlines[g.key].bounds;
      const [u0,v0,step]=tiles[g.key];
      for(const [sx,sy] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        vertices.push(l+(r-l)*sx,b+(t-b)*sy,g.x/306-1,(396-g.y)/306,g.size/306,g.yaw,
                      g.start,g.end,g.turn,g.rise,u0+step*sx,v0+step*sy,g.drift);
      }
    }
    const inkCount=vertices.length/13,inkBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,inkBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const bindings=[["glyphOrigin",4,2],["flight",4,6],["atlasPoint",3,10]].map(([name,n,off])=>[gl.getAttribLocation(program,name),n,off]);
    function drawInk(frame){
      gl.uniform1i(u.kind,2);gl.uniform1f(u.frameNumber,frame);
      gl.bindTexture(gl.TEXTURE_2D,inks);gl.bindBuffer(gl.ARRAY_BUFFER,inkBuffer);
      gl.vertexAttribPointer(attr,2,gl.FLOAT,false,52,0);
      for(const [id,n,off] of bindings){gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,52,off*4);}
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,0,inkCount);
      gl.depthMask(true);
      for(const [id] of bindings)gl.disableVertexAttribArray(id);
    }
    // Dive point computed from the PDF by studio/prepare.py.
    gl.uniform2fv(u.target,score.target);
    const zero=[0,0,0];
    function draw(kind,m,tex,p,r,size){
      gl.uniform1i(u.kind,kind);gl.uniform3fv(u.pos,p);gl.uniform3fv(u.rot,r);gl.uniform2fv(u.size,size);
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.bindBuffer(gl.ARRAY_BUFFER,m.vertices);
      gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.cells);
      gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
    }
    return function drawFrame(frame){
      const dpr=Math.min(devicePixelRatio||1,1.5),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const s=sample(score.sheet,frame),cam=sample(score.camera,frame,4);
      const mobile=matchMedia("(max-width:700px) and (orientation:portrait)").matches;
      const intro=mobile?clamp((113-frame)/22,0,1):0;
      const height=Math.round(h*(1-.51*intro));
      gl.viewport(0,0,w,height);
      gl.clearColor(.981,.982,.972,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      let [x,y,z,dist,tilt]=cam;
      x+=1.42*intro; y+=.02*intro; dist*=1-.43*intro;
      const angle=tilt*rad;
      const yaw=sample(score.cameraTurn,frame)[0]*rad;
      const cy=y-dist*Math.sin(angle);
      gl.uniform3fv(u.camera,[x*Math.cos(yaw)-cy*Math.sin(yaw),x*Math.sin(yaw)+cy*Math.cos(yaw),z+dist*Math.cos(angle)]);
      gl.uniform1f(u.cameraYaw,yaw);gl.uniform1f(u.nearClip,Math.max(.00025,Math.min(.035,dist*.04)));
      gl.uniform1f(u.angle,angle); gl.uniform1f(u.aspect,w/height);
      const fiberProgress=clamp((frame-332)/48,0,1);
      gl.uniform1f(u.fiberReveal,fiberProgress*fiberProgress*(3-2*fiberProgress));
      gl.uniform3fv(u.sheetPos,s.slice(0,3));gl.uniform1f(u.yaw,s[5]*rad);
      gl.uniform2fv(u.bend,s.slice(6,8));
      draw(0,quad,page,zero,zero,[200,200]);
      draw(1,pageMesh,frame<300?page:lifted,s.slice(0,3),s.slice(3,6).map(a=>a*rad),[2,2*792/612]);
      if(frame>=300)drawInk(frame);
    };
  }
  window.PaperScene={init,sample};
})();
