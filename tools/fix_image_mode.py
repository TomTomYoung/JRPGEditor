from pathlib import Path

path = Path("editor.html")
text = path.read_text(encoding="utf-8")


def replace_once(old: str, new: str, label: str) -> None:
    global text
    count = text.count(old)
    if count != 1:
        raise SystemExit(f"{label}: expected exactly one match, found {count}")
    text = text.replace(old, new, 1)


replace_once(
    '<input id="imageSourceFile" type="file" accept="image/png,image/jpeg,image/webp" multiple style="margin-top:8px;max-width:100%" />',
    '<input id="imageSourceFile" type="file" accept="image/png,image/jpeg,image/webp" style="margin-top:8px;max-width:100%" />',
    "remove misleading multiple attribute",
)

replace_once(
    '''        const imageState = {\n          source: null, sourceName: "", width: 16, height: 16, zoom: 20,\n          history: [], future: [], dragging: false, start: null, last: null,\n        };\n''',
    '''        const imageState = {\n          source: null, sourceName: "", width: 16, height: 16, zoom: 20,\n          history: [], future: [], dragging: false, start: null, last: null,\n        };\n        const IMAGE_CANVAS_MAX_SIDE = 2048;\n        let imageAspectSync = false;\n''',
    "add image mode safety state",
)

replace_once(
    '''        function renderImageEditor() {\n          if (!imageCanvas) return;\n          const z = imageState.zoom;\n''',
    '''        function syncImageZoom() {\n          const maxDim = Math.max(1, imageState.width, imageState.height);\n          const safeMax = Math.max(2, Math.min(40, Math.floor(IMAGE_CANVAS_MAX_SIDE / maxDim)));\n          const slider = $("#imageZoom");\n          imageState.zoom = clamp(Math.round(Number(imageState.zoom) || 20), 2, safeMax);\n          if (slider) {\n            slider.max = String(safeMax);\n            slider.value = String(imageState.zoom);\n          }\n          const label = $("#imageZoomText");\n          if (label) label.textContent = `${imageState.zoom}×`;\n          return imageState.zoom;\n        }\n        function renderImageEditor() {\n          if (!imageCanvas) return;\n          const z = syncImageZoom();\n''',
    "cap image display canvas size",
)

replace_once(
    '''        async function loadImageSource(file) {\n          if (!file || !/^image\\/(png|jpeg|webp)$/i.test(file.type)) { imageStatus("PNG / JPEG / WebP を選択してください。"); return; }\n          const img=await loadImageFromFile(file); imageState.source=img; imageState.sourceName=file.name;\n          const preview=$("#imageSourcePreview"); preview.src=img.src; preview.style.display="block";\n          if ($("#imageKeepAspect").checked) { $("#imageHeight").value=Math.max(1,Math.round(Number($("#imageWidth").value)*img.height/img.width)); }\n          imageStatus(`${file.name} (${img.width}×${img.height}) を読み込みました。`);\n        }\n''',
    '''        function syncImageAspectFromWidth() {\n          if (imageAspectSync || !imageState.source || !$("#imageKeepAspect").checked) return;\n          imageAspectSync = true;\n          const width = clamp(parseInt($("#imageWidth").value, 10) || 1, 1, 512);\n          $("#imageWidth").value = width;\n          $("#imageHeight").value = clamp(Math.max(1, Math.round(width * imageState.source.height / imageState.source.width)), 1, 512);\n          imageAspectSync = false;\n        }\n        function syncImageAspectFromHeight() {\n          if (imageAspectSync || !imageState.source || !$("#imageKeepAspect").checked) return;\n          imageAspectSync = true;\n          const height = clamp(parseInt($("#imageHeight").value, 10) || 1, 1, 512);\n          $("#imageHeight").value = height;\n          $("#imageWidth").value = clamp(Math.max(1, Math.round(height * imageState.source.width / imageState.source.height)), 1, 512);\n          imageAspectSync = false;\n        }\n        async function loadImageSource(file) {\n          if (!file || !/^image\\/(png|jpeg|webp)$/i.test(file.type)) { imageStatus("PNG / JPEG / WebP を選択してください。"); return; }\n          const img=await loadImageFromFile(file); imageState.source=img; imageState.sourceName=file.name;\n          const preview=$("#imageSourcePreview"); preview.src=img.src; preview.style.display="block";\n          syncImageAspectFromWidth();\n          imageStatus(`${file.name} (${img.width}×${img.height}) を読み込みました。`);\n        }\n''',
    "make aspect-ratio editing bidirectional",
)

replace_once(
    '''        $("#imageSourceFile").addEventListener("change",e=>{const f=e.target.files&&e.target.files[0];if(f)loadImageSource(f).catch(()=>imageStatus("画像の読み込みに失敗しました。"));});\n        const drop=$("#imageDropZone"); ["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("dragover");})); ["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("dragover");})); drop.addEventListener("drop",e=>{const f=Array.from(e.dataTransfer.files).find(x=>x.type.startsWith("image/"));if(f)loadImageSource(f).catch(()=>imageStatus("画像の読み込みに失敗しました。"));});\n        $("#imageWidth").addEventListener("change",()=>{if(imageState.source&&$("#imageKeepAspect").checked)$("#imageHeight").value=Math.max(1,Math.round(Number($("#imageWidth").value)*imageState.source.height/imageState.source.width));});\n''',
    '''        $("#imageSourceFile").addEventListener("change",async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{await loadImageSource(f);}catch(err){console.error(err);imageStatus("画像の読み込みに失敗しました。");}finally{e.target.value="";}});\n        const drop=$("#imageDropZone"); ["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("dragover");})); ["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("dragover");})); drop.addEventListener("drop",e=>{const f=Array.from(e.dataTransfer.files).find(x=>x.type.startsWith("image/"));if(f)loadImageSource(f).catch(err=>{console.error(err);imageStatus("画像の読み込みに失敗しました。");});});\n        $("#imageWidth").addEventListener("change",syncImageAspectFromWidth);\n        $("#imageHeight").addEventListener("change",syncImageAspectFromHeight);\n        $("#imageKeepAspect").addEventListener("change",()=>{if($("#imageKeepAspect").checked)syncImageAspectFromWidth();});\n''',
    "fix file reload and aspect listeners",
)

replace_once(
    '''        imageCanvas.addEventListener("mousedown",e=>{if(!imageWork.width)return;const p=imagePoint(e),tool=$("#imageTool").value; if(tool==="picker"){const c=getImagePixel(p.x,p.y);$("#imageColor").value="#"+c.slice(0,3).map(v=>v.toString(16).padStart(2,"0")).join("");return;} pushImageHistory();imageState.dragging=true;imageState.start=p;imageState.last=p;const rgba=tool==="eraser"?[0,0,0,0]:hexRgba($("#imageColor").value);if(tool==="fill"){fillImageAt(p,rgba);imageState.dragging=false;}else if(tool==="pen"||tool==="eraser")setImagePixel(p.x,p.y,rgba);renderImageEditor();});\n''',
    '''        imageCanvas.addEventListener("mousedown",e=>{if(e.button!==0||!imageWork.width)return;e.preventDefault();const p=imagePoint(e),tool=$("#imageTool").value; if(tool==="picker"){const c=getImagePixel(p.x,p.y);$("#imageColor").value="#"+c.slice(0,3).map(v=>v.toString(16).padStart(2,"0")).join("");return;} pushImageHistory();imageState.dragging=true;imageState.start=p;imageState.last=p;const rgba=tool==="eraser"?[0,0,0,0]:hexRgba($("#imageColor").value);if(tool==="fill"){fillImageAt(p,rgba);imageState.dragging=false;renderImageEditor();updateImagePalette();return;}else if(tool==="pen"||tool==="eraser")setImagePixel(p.x,p.y,rgba);renderImageEditor();});\n''',
    "fix fill completion and mouse buttons",
)

replace_once(
    '''        window.addEventListener("mouseup",()=>{if(!imageState.dragging)return;const tool=$("#imageTool").value,rgba=tool==="eraser"?[0,0,0,0]:hexRgba($("#imageColor").value),end=imageState.last;if(tool==="line")drawImageLine(imageState.start,end,rgba);if(tool==="rect"){const a=imageState.start,b=end;drawImageLine({x:a.x,y:a.y},{x:b.x,y:a.y},rgba);drawImageLine({x:b.x,y:a.y},{x:b.x,y:b.y},rgba);drawImageLine({x:b.x,y:b.y},{x:a.x,y:b.y},rgba);drawImageLine({x:a.x,y:b.y},{x:a.x,y:a.y},rgba);}imageState.dragging=false;renderImageEditor();updateImagePalette();});\n''',
    '''        window.addEventListener("mouseup",e=>{if(!imageState.dragging)return;const tool=$("#imageTool").value,rgba=tool==="eraser"?[0,0,0,0]:hexRgba($("#imageColor").value),end=imagePoint(e);if(tool==="line")drawImageLine(imageState.start,end,rgba);if(tool==="rect"){const a=imageState.start,b=end;drawImageLine({x:a.x,y:a.y},{x:b.x,y:a.y},rgba);drawImageLine({x:b.x,y:a.y},{x:b.x,y:b.y},rgba);drawImageLine({x:b.x,y:b.y},{x:a.x,y:b.y},rgba);drawImageLine({x:a.x,y:b.y},{x:a.x,y:a.y},rgba);}imageState.dragging=false;imageState.last=end;renderImageEditor();updateImagePalette();});\n''',
    "use mouse-up position for line and rectangle",
)

replace_once(
    '''        $("#imageJsonImport").addEventListener("click",()=>{try{const j=JSON.parse($("#imageJsonBox").value);if(j.version!==1||j.type!=="dq1editor-image"||!Number.isInteger(j.width)||!Number.isInteger(j.height)||j.width<1||j.height<1||typeof j.pixels!=="string")throw new Error();const bytes=base64ToBytes(j.pixels);if(bytes.length!==j.width*j.height*4)throw new Error();imageWork.width=j.width;imageWork.height=j.height;imageState.width=j.width;imageState.height=j.height;imageWorkCtx.putImageData(new ImageData(bytes,j.width,j.height),0,0);imageState.history=[];imageState.future=[];$("#imageWidth").value=j.width;$("#imageHeight").value=j.height;imageState.sourceName=j.metadata&&j.metadata.sourceName||"";renderImageEditor();updateImagePalette();imageStatus("画像JSONを読み込みました。");}catch(e){alert("画像JSONの形式が正しくありません。");}});\n''',
    '''        $("#imageJsonImport").addEventListener("click",()=>{\n          try {\n            const j=JSON.parse($("#imageJsonBox").value);\n            if(j.version!==1||j.type!=="dq1editor-image"||!Number.isInteger(j.width)||!Number.isInteger(j.height)||j.width<1||j.height<1||j.width>512||j.height>512||typeof j.pixels!=="string")throw new Error();\n            const bytes=base64ToBytes(j.pixels);\n            if(bytes.length!==j.width*j.height*4)throw new Error();\n            imageWork.width=j.width;imageWork.height=j.height;imageState.width=j.width;imageState.height=j.height;\n            imageWorkCtx.putImageData(new ImageData(bytes,j.width,j.height),0,0);\n            imageState.history=[];imageState.future=[];imageState.dragging=false;imageState.start=null;imageState.last=null;\n            imageState.source=null;imageState.sourceName=j.metadata&&typeof j.metadata.sourceName==="string"?j.metadata.sourceName:"";\n            $("#imageWidth").value=j.width;$("#imageHeight").value=j.height;\n            if(j.settings&&typeof j.settings==="object"){\n              if(j.settings.sampling==="nearest"||j.settings.sampling==="bilinear")$("#imageSampling").value=j.settings.sampling;\n              const colors=Number(j.settings.colors);if([4,8,16,32,64,256].includes(colors))$("#imageColors").value=String(colors);\n              if(typeof j.settings.dithering==="boolean")$("#imageDither").checked=j.settings.dithering;\n            }\n            if(typeof j.alpha==="boolean")$("#imageKeepAlpha").checked=j.alpha;\n            const preview=$("#imageSourcePreview");preview.removeAttribute("src");preview.style.display="none";\n            renderImageEditor();updateImagePalette();imageStatus("画像JSONを読み込みました。元画像はJSONに含まれないため再ドット化には画像を再読込してください。");\n          } catch(e) {\n            console.error(e);\n            alert("画像JSONの形式が正しくありません。");\n          }\n        });\n''',
    "validate and restore image JSON safely",
)

path.write_text(text, encoding="utf-8")
print("Patched editor.html")
