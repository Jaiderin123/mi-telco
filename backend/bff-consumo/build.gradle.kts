plugins {
    java
    alias(libs.plugins.spring.boot)
    alias(libs.plugins.spring.dependency.management)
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
    implementation("org.springframework.boot:spring-boot-starter-restclient") // autoconfigura RestClient.Builder (en Boot 4 ya no viene con webmvc)
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation(libs.springdoc.webmvc.ui)
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
    testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    implementation("org.springframework.cloud:spring-cloud-starter-circuitbreaker-resilience4j")
    testImplementation("org.springframework.cloud:spring-cloud-starter-contract-stub-runner")
    testRuntimeOnly("io.projectreactor:reactor-core") // Stub Runner lo necesita aunque la app sea MVC
}

dependencyManagement {
    imports {
        mavenBom(libs.spring.cloud.bom.get().toString())
        mavenBom(libs.spring.cloud.contract.bom.get().toString())
    }
    dependencies {
        // Ver comentario en gradle/libs.versions.toml
        dependency(libs.spring.cloud.test.support.get().toString())
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}

// El consumidor prueba contra los stubs del productor: ms-clientes los publica en ~/.m2 antes de las pruebas
tasks.test {
    dependsOn(":ms-clientes:publishToMavenLocal")
    // Los stubs viven fuera del build (~/.m2): se declaran los contratos del productor como entrada para que
    // Gradle (y su caché) vuelva a ejecutar estas pruebas cuando el contrato cambie
    inputs.dir(project(":ms-clientes").projectDir.resolve("src/contractTest/resources/contracts"))
        .withPathSensitivity(PathSensitivity.RELATIVE)
        .withPropertyName("contratosMsClientes")
}
