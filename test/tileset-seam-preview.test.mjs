import assert from "node:assert/strict";
import test from "node:test";
import { buildSeamPreview } from "../src/tileset-seam-preview.mjs";

const pixel = (image,x,y) => [...image.pixels.subarray((y*image.width+x)*4,(y*image.width+x)*4+4)];

test("seam preview repeats non-square tiles without stretching, filtering, or changing RGBA", () => {
  const source = new Uint8ClampedArray([255,0,0,255, 0,0,255,1, 99,100,101,0, 20,40,60,128, 1,2,3,255, 4,5,6,255]);
  const result = buildSeamPreview({tileWidth:3,tileHeight:2,centerId:7,pixelsById:new Map([[7,source]])});
  assert.equal(result.width,9); assert.equal(result.height,6); assert.deepEqual(result.missing,[]);
  for (let y=0;y<6;y++) for (let x=0;x<9;x++) {
    const i=((y%2)*3+x%3)*4;
    assert.deepEqual(pixel(result,x,y),[...source.subarray(i,i+4)]);
  }
  result.pixels[0]=0; assert.equal(source[0],255);
});

test("each neighbor resolves a logical ID or explicit blank independently of the center", () => {
  const pixelsById = new Map([[0,new Uint8Array([10,0,0,255])],[9,new Uint8Array([0,20,0,255])],
    [4294967296,new Uint8Array([0,0,30,255])]]);
  const neighbors={nw:9,n:null,ne:4294967296,w:'center',center:9,e:9,sw:null,s:4294967296,se:0};
  const before=structuredClone({pixelsById,neighbors});
  const result=buildSeamPreview({tileWidth:1,tileHeight:1,centerId:0,neighbors,pixelsById});
  assert.deepEqual([...result.pixels],[0,20,0,255, 0,0,0,0, 0,0,30,255,
    10,0,0,255, 10,0,0,255, 0,20,0,255, 0,0,0,0, 0,0,30,255, 10,0,0,255]);
  assert.deepEqual({pixelsById,neighbors},before);
});

test("missing pixels leave only those cells blank and report their positions and IDs", () => {
  const result=buildSeamPreview({tileWidth:1,tileHeight:1,centerId:2,
    neighbors:{n:9,e:null},pixelsById:new Map([[2,new Uint8Array([255,0,0,255])]])});
  assert.deepEqual(result.missing,[{position:'n',id:9}]);
  assert.deepEqual(pixel(result,1,0),[0,0,0,0]);
  assert.deepEqual(pixel(result,2,1),[0,0,0,0]);
  assert.deepEqual(pixel(result,1,1),[255,0,0,255]);
});

test("invalid IDs, dimensions and pixel buffers are rejected before presenting a preview", () => {
  const good={tileWidth:1,tileHeight:1,centerId:2,pixelsById:new Map([[2,new Uint8Array(4)]])};
  for (const tileWidth of [0,-1,1.5,Number.MAX_SAFE_INTEGER]) assert.throws(()=>buildSeamPreview({...good,tileWidth}),/dimensions|pixel limit/);
  assert.throws(()=>buildSeamPreview({...good,tileWidth:2000,tileHeight:2000}),/pixel limit/);
  assert.throws(()=>buildSeamPreview({...good,centerId:-1}),/tile ID/);
  for (const e of [-1,1.5,'9',Number.MAX_SAFE_INTEGER+1]) assert.throws(()=>buildSeamPreview({...good,neighbors:{e}}),/tile ID/);
  for (const source of [null,[],new Uint8Array(3),new Float32Array(4)]) assert.throws(()=>buildSeamPreview({...good,pixelsById:new Map([[2,source]])}),/RGBA/);
  assert.throws(()=>buildSeamPreview({...good,pixelsById:{}}),/Map/);
});
