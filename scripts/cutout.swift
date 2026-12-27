// Cut a product out of its studio background, tight to the subject.
//   swift cutout.swift <outDir> <img...>
// Writes <name>.png per input and prints one line per success: "<name> <w> <h>", so a manifest of
// the cropped dimensions can be built without opening the images again.

import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let args = Array(CommandLine.arguments.dropFirst())
guard args.count > 1 else {
    FileHandle.standardError.write("usage: cutout <outDir> <img...>\n".data(using: .utf8)!)
    exit(2)
}
let outDir = URL(fileURLWithPath: args[0], isDirectory: true)
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
let ctx = CIContext(options: [.useSoftwareRenderer: false])
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

for path in args.dropFirst() {
    let url = URL(fileURLWithPath: path)
    guard let src = CGImageSourceCreateWithURL(url as CFURL, nil),
          let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { continue }
    let handler = VNImageRequestHandler(cgImage: cg, options: [:])
    let request = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([request])
        guard let result = request.results?.first else { continue }
        let buffer = try result.generateMaskedImage(
            ofInstances: result.allInstances,
            from: handler,
            croppedToInstancesExtent: true
        )
        let ci = CIImage(cvPixelBuffer: buffer)
        let name = url.deletingPathExtension().lastPathComponent
        let out = outDir.appendingPathComponent(name + ".png")
        try ctx.writePNGRepresentation(of: ci, to: out, format: .RGBA8, colorSpace: colorSpace)
        let w = CVPixelBufferGetWidth(buffer)
        let h = CVPixelBufferGetHeight(buffer)
        print("\(name) \(w) \(h)")
    } catch {
        FileHandle.standardError.write("! \(path): \(error.localizedDescription)\n".data(using: .utf8)!)
    }
}
