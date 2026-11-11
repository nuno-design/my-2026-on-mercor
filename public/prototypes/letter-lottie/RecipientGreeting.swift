// Integration example for Lottie iOS 4.x. Validate with the app's pinned version.
// Add the JSON files and Inter-Regular.ttf to the app target. Register the font
// in Info.plist -> UIAppFonts before constructing this controller.
import UIKit
import CoreText
import Lottie

private struct NoteMetadata: Decodable {
  struct Greeting: Decodable {
    let layerName: String
    let sourceText: String
    let fontSize: CGFloat
    let maxWidth: CGFloat
    let supportedCodePoints: [UInt32]
  }
  let greeting: Greeting
}

private struct NoteFontProvider: AnimationFontProvider {
  func fontFor(family: String, size: CGFloat) -> CTFont? {
    CTFontCreateWithName("Inter-Regular" as CFString, size, nil)
  }
}

@MainActor
final class RecipientGreetingController {
  enum SetupError: Error { case missingMetadata, missingRegisteredFont, unsupportedName }
  private let view: LottieAnimationView
  private let policy: NoteMetadata.Greeting
  private let font: UIFont
  private let allowed: Set<UInt32>

  init(view: LottieAnimationView, bundle: Bundle = .main) throws {
    guard let url = bundle.url(forResource: "personal-note", withExtension: "json") else {
      throw SetupError.missingMetadata
    }
    let policy = try JSONDecoder().decode(NoteMetadata.self, from: Data(contentsOf: url)).greeting
    guard let font = UIFont(name: "Inter-Regular", size: policy.fontSize) else {
      throw SetupError.missingRegisteredFont
    }
    self.view = view
    self.policy = policy
    self.font = font
    self.allowed = Set(policy.supportedCodePoints)
    view.fontProvider = NoteFontProvider()
  }

  // Call on the main thread before playback and whenever the recipient changes.
  // Returns the rendered greeting; never resets scroll progress or animation time.
  @discardableResult
  func setName(_ rawName: String) throws -> String {
    let name = rawName.precomposedStringWithCanonicalMapping
      .replacingOccurrences(of: "[\\x00-\\x1F\\x7F]", with: " ", options: .regularExpression)
      .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
      .trimmingCharacters(in: .whitespacesAndNewlines)
    guard name.unicodeScalars.allSatisfy({ allowed.contains($0.value) }) else {
      throw SetupError.unsupportedName // Keep the previous greeting; show an input error.
    }
    var shortened = name
    var greeting = name.isEmpty ? policy.sourceText : "Hi \(name),"
    while !shortened.isEmpty && (greeting as NSString).size(withAttributes: [.font: font]).width > policy.maxWidth {
      shortened.removeLast() // Swift Character preserves grapheme clusters.
      greeting = "Hi \(shortened)…,"
    }
    view.textProvider = DictionaryTextProvider([policy.layerName: greeting])
    // Use the complete name for accessibility even if the visible line shortens.
    return greeting
  }
}
