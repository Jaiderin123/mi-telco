// Declara los plugins una sola vez para todo el build; cada servicio los aplica en su build.gradle.kts
plugins {
    alias(libs.plugins.spring.boot) apply false
    alias(libs.plugins.spring.dependency.management) apply false
    alias(libs.plugins.spring.cloud.contract) apply false
}
