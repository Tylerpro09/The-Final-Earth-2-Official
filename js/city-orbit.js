/* Perspective WebGL view of the active The Final Earth 2 city. No game-state writes. */
(function () {
    "use strict";
    var opened = null;
    var terrainProfiles = new WeakMap();
    var terrainTint = [0.45, 0.32, 0.25];
    var colors = {
        Houses: [0.42, 0.68, 0.72], Production: [0.75, 0.52, 0.33],
        Services: [0.58, 0.64, 0.79], Entertainment: [0.66, 0.49, 0.73],
        Transportation: [0.56, 0.65, 0.70], "Unique Buildings": [0.80, 0.66, 0.39]
    };
    function profile(canvas, w, h) {
        if (canvas && terrainProfiles.has(canvas)) return terrainProfiles.get(canvas);
        var points = [], step = Math.max(3, Math.ceil(w / 130)), pixels = null;
        try { if (canvas) pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data; } catch (_) {}
        function at(x) {
            if (pixels) {
                for (var y = canvas.height - 1; y >= 0; y--) {
                    if (pixels[(y * canvas.width + Math.min(x, canvas.width - 1)) * 4 + 3] > 0) return y + 1;
                }
            }
            return Math.max(3, h * Math.sin(Math.PI * x / w) * .8);
        }
        for (var x = 0; x < w; x += step) points.push([x, at(x)]);
        points.push([w, at(w - 1)]);
        if (canvas) terrainProfiles.set(canvas, points);
        return points;
    }
    function mesh(city) {
        var data = [], minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        function bounds(x, y) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
        function quad(a,b,c,d,color,light) {
            for (var v of [a,b,c,a,c,d]) data.push(v[0],v[1],v[2],color[0]*light,color[1]*light,color[2]*light);
        }
        function box(x,y,z,w,h,d,color) {
            var a=[x,y,z], b=[x+w,y,z], c=[x+w,y+h,z], e=[x,y+h,z];
            var A=[x,y,z+d], B=[x+w,y,z+d], C=[x+w,y+h,z+d], E=[x,y+h,z+d];
            quad(a,b,c,e,color,.68); quad(A,B,C,E,color,.90); quad(a,A,E,e,color,.58);
            quad(b,B,C,c,color,.77); quad(e,c,C,E,color,1.13); quad(a,b,B,A,color,.47);
        }
        function building(p) {
            var x=p.position.x+1,y=-p.position.y-20,z=-13;
            var color=colors[p.info&&p.info.category]||[.63,.63,.71];
            box(x,y,z,18,19,26,color);
            box(x-1,y+19,z-1,20,2,28,color);
            for(var j=0;j<3;j++) {
                var c=j===0?[.93,.76,.42]:[.24,.4,.51];
                box(x+2+j*5,y+8,z+26,3,5,.6,c);
                box(x+2+j*5,y+8,z-.6,3,5,.6,c);
            }
            box(x+7,y,z+26,4,7,.65,[.19,.24,.32]);
            var cat=p.info&&p.info.category;
            if(cat==="Production") box(x+10,y+20,-7,4,6,4,color);
            bounds(x,y);bounds(x+18,y+26);
        }
        for (var w of city.worlds || []) {
            var r=w.rect;if(!r)continue;
            if(r.width>0&&r.height>0) {
                var y=-r.y, depth=Math.max(24,Math.min(54,r.width/7)), pts=profile(w.terrainCanvas,r.width,r.height);
                bounds(r.x,y-r.height); bounds(r.x+r.width,y);
                for(var i=1;i<pts.length;i++) {
                    var l=pts[i-1],q=pts[i],x1=r.x+l[0],x2=r.x+q[0],bottom1=y-l[1],bottom2=y-q[1];
                    quad([x1,y,depth],[x2,y,depth],[x2,bottom2,depth],[x1,bottom1,depth],terrainTint,.90);
                    quad([x1,y,-depth],[x2,y,-depth],[x2,bottom2,-depth],[x1,bottom1,-depth],terrainTint,.72);
                    quad([x1,bottom1,-depth],[x2,bottom2,-depth],[x2,bottom2,depth],[x1,bottom1,depth],terrainTint,.63);
                    quad([x1,y,-depth],[x2,y,-depth],[x2,y,depth],[x1,y,depth],[.37,.53,.30],1);
                }
                box(r.x,y-3,-depth,.6,3,depth*2,terrainTint);box(r.x+r.width-.6,y-3,-depth,.6,3,depth*2,terrainTint);
            }
            for(var col of w.permanents || []) for(var p of col) {
                if (!p||!p.position) continue;
                if (p.isBuilding) building(p);
                else if (/Forest|Tree/.test(p.className||"")) {
                    var x=p.position.x+10, y=-w.rect.y;
                    box(x-1,y,-1,2,9,2,[.42,.29,.21]);box(x-4,y+7,-4,8,6,8,[.24,.53,.43]);box(x-3,y+13,-3,6,4,6,[.38,.65,.47]);
                } else if (/Rock|Stone/.test(p.className||"")) {
                    box(p.position.x+4,-w.rect.y,-5,12,5,10,[.53,.54,.61]);
                }
            }
        }
        if (!Number.isFinite(minX)) { minX=-100;maxX=100;minY=-60;maxY=40; }
        return {data:new Float32Array(data),x:(minX+maxX)/2,y:(minY+maxY)/2,span:Math.max(maxX-minX,maxY-minY,100)};
    }
    function sceneSignature(city) {
        var parts = [];
        for(var w of city.worlds||[]) {
            if(!w.rect)continue;
            parts.push([w.rect.x,w.rect.y,w.rect.width,w.rect.height,w.seed].join(","));
            for(var col of w.permanents||[]) for(var p of col) if(p&&p.position) parts.push([p.id,p.className,p.position.x,p.position.y].join(","));
        }
        return parts.join("|");
    }
    function mul(a,b) {
        var out=new Float32Array(16);
        for(var c=0;c<4;c++)for(var r=0;r<4;r++)out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
        return out;
    }
    function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
    function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
    function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
    function camera(x,y,yaw,pitch,distance,aspect,far) {
        var eye=[x+Math.sin(yaw)*Math.cos(pitch)*distance,y+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance];
        var z=norm([eye[0]-x,eye[1]-y,eye[2]]),right=norm(cross([0,1,0],z)),up=cross(z,right);
        var view=[right[0],up[0],z[0],0,right[1],up[1],z[1],0,right[2],up[2],z[2],0,-dot(right,eye),-dot(up,eye),-dot(z,eye),1];
        var f=1/Math.tan(Math.PI/9), near=.7, r=1/(near-far);
        return mul([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*r,-1,0,0,2*far*near*r,0],view);
    }
    function program(gl) {
        function shader(kind,src){var a=gl.createShader(kind);gl.shaderSource(a,src);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw new Error("No se pudo iniciar el visor 3D.");return a;}
        var p=gl.createProgram(), v=shader(gl.VERTEX_SHADER,"attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 col;void main(){col=c;gl_Position=m*vec4(p,1.0);}"),f=shader(gl.FRAGMENT_SHADER,"precision mediump float;varying vec3 col;void main(){gl_FragColor=vec4(col,1.0);}");
        gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error("No se pudo iniciar el visor 3D.");
        return p;
    }
    function open(city) {
        if(opened)return;
        var panel=document.createElement("section");
        panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","Vista 3D de la colonia");
        panel.style.cssText="position:fixed;inset:0;z-index:3000;background:#11142c;color:#f2f5ff;font:15px system-ui,sans-serif;display:flex;flex-direction:column;touch-action:none;box-sizing:border-box";
        var head=document.createElement("header");
        head.style.cssText="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:#19233e;border-bottom:1px solid #415273";
        var title=document.createElement("strong");title.textContent=city.displayOnly?"Vista 3D · colonia de muestra":"Vista 3D · "+(city.cityName||"tu colonia");title.style.fontSize="18px";head.appendChild(title);
        var controls=document.createElement("div");controls.style.cssText="display:flex;gap:6px;flex-wrap:wrap";
        function button(label,action){var b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="min-height:42px;border:1px solid #6e91ad;border-radius:7px;background:#263e60;color:#fff;font:inherit;padding:4px 10px;cursor:pointer";b.addEventListener("click",action);controls.appendChild(b);return b;}
        var canvas=document.createElement("canvas");canvas.tabIndex=0;canvas.setAttribute("aria-label","Colonia con cámara en perspectiva");canvas.style.cssText="flex:1;min-height:0;width:100%;display:block;touch-action:none;image-rendering:auto;cursor:grab";
        var foot=document.createElement("footer");foot.textContent="Arrastra para girar · Usa la rueda o los botones para acercarte · Construye desde la vista 2D.";foot.style.cssText="font-size:13px;text-align:center;padding:7px 10px;background:#19233e;color:#cfddf6";
        head.appendChild(controls);panel.appendChild(head);panel.appendChild(canvas);panel.appendChild(foot);
        var gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power"});
        if(!gl)throw new Error("Tu navegador no pudo abrir WebGL. El juego sigue disponible en 2D.");
        var p=program(gl),vb=gl.createBuffer(),m=gl.getUniformLocation(p,"m"),positions=gl.getAttribLocation(p,"p"),colors=gl.getAttribLocation(p,"c");
        gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.enableVertexAttribArray(positions);gl.vertexAttribPointer(positions,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(colors);gl.vertexAttribPointer(colors,3,gl.FLOAT,false,24,12);gl.enable(gl.DEPTH_TEST);gl.clearColor(.072,.065,.16,1);
        var scene, key, frame=0, yaw=.56,pitch=.52,zoom=1, pointer=null,lastX=0,lastY=0, dirty=true, lastCheck=-Infinity;
        function changeZoom(n){zoom=Math.max(.36,Math.min(3,zoom*n));dirty=true;}
        function reset(){yaw=.56;pitch=.52;zoom=1;dirty=true;}
        function close(){if(opened!==panel)return;opened=null;cancelAnimationFrame(frame);gl.deleteBuffer(vb);gl.deleteProgram(p);var lose=gl.getExtension("WEBGL_lose_context");if(lose)lose.loseContext();panel.remove();}
        button("Alejar",function(){changeZoom(1.2)});button("Acercar",function(){changeZoom(1/1.2)});button("Centrar",reset);
        var closeButton=button("Volver a 2D",close);closeButton.style.background="#296e6d";
        panel.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Escape"){e.preventDefault();close();}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();yaw+=e.key==="ArrowRight"?.15:-.15;dirty=true;}else if(e.key==="Tab"){var all=Array.from(controls.children),at=all.indexOf(document.activeElement);if(at===-1){e.preventDefault();all[e.shiftKey?all.length-1:0].focus()}else if(e.shiftKey&&at===0){e.preventDefault();all[all.length-1].focus()}else if(!e.shiftKey&&at===all.length-1){e.preventDefault();all[0].focus()}}});
        for(var name of ["mousedown","mouseup","mousemove","click","touchstart","touchmove","touchend","wheel"])panel.addEventListener(name,function(e){e.stopPropagation()},{passive:true});
        canvas.addEventListener("pointerdown",function(e){if(pointer!==null)return;canvas.focus();pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(pointer);canvas.style.cursor="grabbing";});
        canvas.addEventListener("pointermove",function(e){if(e.pointerId!==pointer)return;yaw-=(e.clientX-lastX)*.011;pitch=Math.max(.09,Math.min(1.43,pitch-(e.clientY-lastY)*.009));lastX=e.clientX;lastY=e.clientY;dirty=true;});
        function release(e){if(e.pointerId===pointer){pointer=null;canvas.style.cursor="grab";}}
        canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);canvas.addEventListener("lostpointercapture",release);
        canvas.addEventListener("wheel",function(e){e.preventDefault();changeZoom(e.deltaY<0?.89:1.13);},{passive:false});
        opened=panel;document.body.appendChild(panel);closeButton.focus();
        canvas.addEventListener("webglcontextlost",function(e){if(opened===panel){e.preventDefault();close();window.alert("Se cerró la vista 3D al perder WebGL. Puedes seguir en 2D.");}});
        function draw(time){
            if(opened!==panel)return;
            if(time-lastCheck>650){lastCheck=time;var sig=sceneSignature(city);if(sig!==key){key=sig;scene=mesh(city);gl.bufferData(gl.ARRAY_BUFFER,scene.data,gl.STATIC_DRAW);dirty=true;}}
            var scale=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
            if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true;}
            if(dirty&&scene){var aspect=w/h, distance=scene.span*Math.max(1,1/aspect)*1.02*zoom;gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(m,false,camera(scene.x,scene.y,yaw,pitch,distance,aspect,Math.max(1000,distance+scene.span*5)));gl.drawArrays(gl.TRIANGLES,0,scene.data.length/6);dirty=false;}
            frame=requestAnimationFrame(draw);
        }
        frame=requestAnimationFrame(draw);
    }
    window.TFE2Orbit={open:open};
})();
