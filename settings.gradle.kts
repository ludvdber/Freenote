// Le miroir Maven Central hébergé par Google passe en premier, Maven Central reste en repli.
// Raison : Maven Central limite le débit des IP partagées (runners GitHub) et renvoie 429 Too Many
// Requests dès que le cache Gradle est invalidé (montée de version de Spring Boot → tout est
// re-téléchargé). Le CI tombait alors en 18 s à la configuration, sans rien compiler (vu le 2026-12-10).
// Même contenu, mêmes artefacts : seul l'hôte change.
// NB : pluginManagement doit rester la première instruction du fichier (règle Gradle), d'où l'URL répétée.
pluginManagement {
    repositories {
        maven("https://maven-central.storage-download.googleapis.com/maven2/")
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        maven("https://maven-central.storage-download.googleapis.com/maven2/")
        mavenCentral()
    }
}

rootProject.name = "freenote"
