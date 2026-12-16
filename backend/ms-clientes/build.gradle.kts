import org.springframework.cloud.contract.verifier.config.TestFramework

plugins {
    java
    `maven-publish`
    alias(libs.plugins.spring.boot)
    alias(libs.plugins.spring.dependency.management)
    alias(libs.plugins.spring.cloud.contract)
}

group = "com.mitelco"
version = "0.1.0-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation(libs.springdoc.webmvc.ui)
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
    testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    testImplementation("org.springframework.cloud:spring-cloud-starter-contract-verifier")
}

dependencyManagement {
    imports {
        mavenBom(libs.spring.cloud.contract.bom.get().toString())
    }
}

// Productor de contratos: contratos en src/contractTest/resources/contracts, clase base en src/contractTest/java
contracts {
    testFramework = TestFramework.JUNIT5
    baseClassForTests = "com.mitelco.msclientes.ContractBaseTest"
    // TEMPORAL (esqueleto sin contratos aún): quitar esta línea al agregar los contratos de la §8 de la especificación
    failOnNoContracts = false
}

// Publica el jar de la app + el jar de stubs (consumido por bff-consumo con Stub Runner)
publishing {
    publications {
        create<MavenPublication>("mavenJava") {
            from(components["java"])
            artifact(tasks.named("verifierStubsJar"))
        }
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}
