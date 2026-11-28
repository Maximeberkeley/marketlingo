import AppIntents
import Foundation
import WidgetKit

// Buttons inside the widgets. Each runs in the widget's own process without
// opening the app, so they only touch the shared store: no network, no XP.
// WidgetKit reloads the timeline after perform() returns.

struct PokeLeoIntent: AppIntent {
    static let title: LocalizedStringResource = "Poke Leo"
    static let description: IntentDescription? = IntentDescription("Leo reacts when you tap him.")

    func perform() async throws -> some IntentResult {
        let defaults = MLStore.defaults
        defaults.set(defaults.integer(forKey: MLStore.pokeCountKey) + 1, forKey: MLStore.pokeCountKey)
        defaults.set(Date().timeIntervalSince1970, forKey: MLStore.pokeAtKey)
        return .result()
    }
}

struct FlipTermIntent: AppIntent {
    static let title: LocalizedStringResource = "Flip the card"
    static let description: IntentDescription? = IntentDescription("Shows what the term means.")

    func perform() async throws -> some IntentResult {
        MLDeck.setFlipped(true)
        return .result()
    }
}

struct GotItTermIntent: AppIntent {
    static let title: LocalizedStringResource = "Got it"
    static let description: IntentDescription? = IntentDescription("Moves on to the next term.")

    func perform() async throws -> some IntentResult {
        MLDeck.advance(gotIt: true)
        return .result()
    }
}

struct AgainTermIntent: AppIntent {
    static let title: LocalizedStringResource = "Again later"
    static let description: IntentDescription? = IntentDescription("Brings this term back after a few cards.")

    func perform() async throws -> some IntentResult {
        MLDeck.advance(gotIt: false)
        return .result()
    }
}
