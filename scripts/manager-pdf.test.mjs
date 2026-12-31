import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument,PageSizes,PDFName} from "pdf-lib";
import {managerPdf} from "../src/lib/manager-pdf.ts";
import sharp from "sharp";

test("manager PDF keeps one A4 sheet per rendered card page",async()=>{
  const png=await sharp({create:{width:12,height:17,channels:3,background:"white"}}).png().toBuffer();
  const pdf=await PDFDocument.load(await managerPdf([png,png]));
  assert.equal(pdf.getTitle(),"Irkaz Sales Report");
  assert.equal(pdf.getPageCount(),2);
  for(const page of pdf.getPages()){
    assert.deepEqual([page.getWidth(),page.getHeight()],PageSizes.A4);
    assert.equal(page.node.Resources().lookup(PDFName.of("XObject")).keys().length,1);
  }
  await assert.rejects(managerPdf([]),/Missing report pages/);
});
