// swift-tools-version: 5.9
// Mall: appen som SwiftPM-app för xtool (bygge utan Mac, i WSL). forbered.sh fyller i namnet (variant.sh) och
// Capacitor-versionen ur app/ios/App/CapApp-SPM/Package.swift; plugins/ fylls med kopior ur app/node_modules.
import PackageDescription

let package = Package(
    name: "@APPNAMN@",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "@APPNAMN@", targets: ["@APPNAMN@"]),
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "@CAPVER@"),
        .package(name: "CapacitorCommunityInAppReview", path: "plugins/in-app-review"),
        .package(name: "CapacitorBackgroundRunner", path: "plugins/background-runner"),
        .package(name: "CapacitorLocalNotifications", path: "plugins/local-notifications"),
        .package(name: "CapgoCapacitorUpdater", path: "plugins/capacitor-updater"),
        .package(name: "CapgoNativePurchases", path: "plugins/native-purchases"),
        .package(name: "EightbitcatGameCenter", path: "plugins/game-center"),
    ],
    targets: [
        .target(
            name: "@APPNAMN@",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "CapacitorCommunityInAppReview", package: "CapacitorCommunityInAppReview"),
                .product(name: "CapacitorBackgroundRunner", package: "CapacitorBackgroundRunner"),
                .product(name: "CapacitorLocalNotifications", package: "CapacitorLocalNotifications"),
                .product(name: "CapgoCapacitorUpdater", package: "CapgoCapacitorUpdater"),
                .product(name: "CapgoNativePurchases", package: "CapgoNativePurchases"),
                .product(name: "EightbitcatGameCenter", package: "EightbitcatGameCenter"),
            ]
        ),
    ]
)
