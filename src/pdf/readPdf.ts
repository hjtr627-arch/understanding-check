import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { parseTimetable, type ParsedWeek, type TextItem } from './parseTimetable'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/** 주간학습안내 PDF 첫 쪽을 읽어 시간표로 바꾼다. */
export async function readTimetablePdf(file: File): Promise<ParsedWeek> {
  const data = new Uint8Array(await file.arrayBuffer())
  const doc = await pdfjs.getDocument({ data }).promise
  const page = await doc.getPage(1)
  const viewport = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  const items: TextItem[] = []
  for (const it of content.items) {
    if (!('str' in it)) continue
    items.push({
      str: it.str,
      x: it.transform[4],
      y: viewport.height - it.transform[5] - (it.height || 8),
      width: it.width,
    })
  }
  if (items.length === 0) {
    throw new Error('PDF에서 글자를 찾지 못했습니다. 스캔한 그림 PDF가 아닌지 확인해 주세요.')
  }
  return parseTimetable(items)
}
