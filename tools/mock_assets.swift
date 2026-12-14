// 목데이터 사진 손질: img/mock/m01.jpg~m19.jpg(Gemini 1024)를 받은 뒤 한 번 돌린다.
//   swift tools/mock_assets.swift img/mock
// 하는 일: ① 모든 mNN.jpg를 900px JPEG(품질 .72, 한 장 150KB 안팎)로 줄인다(앱이 올리는 사진과 같은 크기)
//          ② 스티커 조각(m08, m15) → mNNs.png : 가운데를 8각형으로 오리고 흰 종이 테두리(js/photos.js scissorSticker와 같은 모양)
//          ③ 둘만 보기 조각(m17, m19) → mNNm.png : 10×10 모자이크를 200px로 키운 판(js/photos.js mosaic과 같은 모양)
// 어느 조각이 스티커·둘만 보기인지는 supabase/migrations/20261215020000_juwo_mock.sql 과 맞춘다.
import AppKit

let dir = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "img/mock"
let stickers = ["m08", "m15"], secrets = ["m17", "m19"]

func load(_ p: String) -> CGImage? {
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil) else { return nil }
  return CGImageSourceCreateImageAtIndex(src, 0, nil)
}
func save(_ img: CGImage, _ p: String, _ type: String, _ q: Double = 0.85) {
  let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: p) as CFURL, type as CFString, 1, nil)!
  CGImageDestinationAddImage(dst, img, [kCGImageDestinationLossyCompressionQuality: q] as CFDictionary)
  CGImageDestinationFinalize(dst)
}
func canvas(_ w: Int, _ h: Int) -> CGContext {
  CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
}
// 가운데 정사각형으로 잘라 size로
func square(_ im: CGImage, _ size: Int) -> CGImage {
  let s = min(im.width, im.height)
  let crop = im.cropping(to: CGRect(x: (im.width - s) / 2, y: (im.height - s) / 2, width: s, height: s))!
  let c = canvas(size, size); c.interpolationQuality = .high
  c.draw(crop, in: CGRect(x: 0, y: 0, width: size, height: size)); return c.makeImage()!
}
func sticker(_ im: CGImage) -> CGImage {
  let S = 512.0, c = canvas(512, 512)
  var pts: [CGPoint] = []
  for i in 0..<8 { let a = Double(i) / 8 * .pi * 2 + 0.2; let r = S * (0.40 + Double((i * 37) % 7) / 100); pts.append(CGPoint(x: S / 2 + cos(a) * r, y: S / 2 + sin(a) * r)) }
  func path(_ grow: Double) -> CGPath {
    let p = CGMutablePath()
    for (i, q) in pts.enumerated() { let dx = q.x - S / 2, dy = q.y - S / 2, l = (dx * dx + dy * dy).squareRoot(); let r = CGPoint(x: q.x + dx / l * grow, y: q.y + dy / l * grow); i == 0 ? p.move(to: r) : p.addLine(to: r) }
    p.closeSubpath(); return p
  }
  c.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.addPath(path(14)); c.fillPath()
  c.saveGState(); c.addPath(path(0)); c.clip(); c.interpolationQuality = .high
  c.draw(im, in: CGRect(x: 0, y: 0, width: S, height: S)); c.restoreGState()
  return c.makeImage()!
}
func mosaic(_ im: CGImage) -> CGImage {
  let t = canvas(10, 10); t.interpolationQuality = .medium; t.draw(im, in: CGRect(x: 0, y: 0, width: 10, height: 10))
  let c = canvas(200, 200); c.interpolationQuality = .none; c.draw(t.makeImage()!, in: CGRect(x: 0, y: 0, width: 200, height: 200))
  return c.makeImage()!
}

var n = 0
for i in 1...19 {
  let f = String(format: "m%02d", i), p = "\(dir)/\(f).jpg"
  guard let raw = load(p) else { print("없음: \(p)"); continue }
  let im = square(raw, min(900, min(raw.width, raw.height)))
  save(im, p, "public.jpeg", 0.72); n += 1
  if stickers.contains(f) { save(sticker(im), "\(dir)/\(f)s.png", "public.png"); print("스티커: \(f)s.png") }
  if secrets.contains(f) { save(mosaic(im), "\(dir)/\(f)m.png", "public.png"); print("모자이크: \(f)m.png") }
}
print("줄인 사진 \(n)장")
