import SwiftUI
import WidgetKit

@main
struct MarketLingoWidgetBundle: WidgetBundle {
    var body: some Widget {
        LeoWidget()
        TodayPathWidget()
        FlipCardWidget()
    }
}
