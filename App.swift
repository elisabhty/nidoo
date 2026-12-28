import SwiftUI
import WidgetKit
@main struct Z: App { var body: some Scene { WindowGroup { Text("Zebulon").onAppear { WidgetCenter.shared.reloadAllTimelines() } } } }
