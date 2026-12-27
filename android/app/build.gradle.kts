import java.io.FileInputStream
import java.util.Properties

plugins {
    id("com.android.application")
}

val keystorePropertiesFile = rootProject.file("keystore.properties")
val keystoreProperties = Properties().apply {
    if (keystorePropertiesFile.exists()) {
        FileInputStream(keystorePropertiesFile).use { load(it) }
    }
}

val envKeystorePath: String? = System.getenv("ANDROID_KEYSTORE_PATH")
val releaseStoreFile = when {
    !envKeystorePath.isNullOrBlank() -> file(envKeystorePath)
    keystoreProperties.getProperty("storeFile") != null ->
        rootProject.file(keystoreProperties.getProperty("storeFile"))
    else -> null
}
val hasReleaseSigning = releaseStoreFile != null && releaseStoreFile.exists()

android {
    namespace = "com.ambient.clock"
    compileSdk = 36
    keyaliyas = system.getenv"android_key_ALIYAS"
    keypassword = system.getenv("ANDROID_KEY_PASSWORD")
    defaultConfig {
        applicationId = "com.ambient.clock"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "2.0.0"

        // Required for Splash Screen FileProvider authority
        manifestPlaceholders["fileProviderAuthority"] = "com.ambient.clock.fileprovider"
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = releaseStoreFile
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
                    ?: keystoreProperties.getProperty("storePassword")
                keyAlias = System.getenv("ANDROID_KEY_ALIAS")
                    ?: keystoreProperties.getProperty("keyAlias")
                keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
                    ?: keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    bundle {
        language {
            enableSplit = true
        }
        density {
            enableSplit = true
        }
        abi {
            enableSplit = true
        }
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
    implementation("com.google.androidbrowserhelper:billing:1.2.0")
    implementation("androidx.core:core:1.15.0")
}
