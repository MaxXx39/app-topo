package ch.apptopo

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Base64

/**
 * Fonctions de l'appli Android que l'appli web peut appeler (objet window.AppliAndroid,
 * côté web : src/android/pont.js). Elles sont appelées hors de l'écran (fil « JavaBridge ») :
 * on repasse sur l'écran avant d'afficher quoi que ce soit.
 * Dans l'autre sens, l'état du récepteur est envoyé à la page 5 fois par seconde
 * (fonction window.recevoirEtatRecepteur, voir EcranPrincipal).
 */
class PontAndroid(private val ecran: EcranPrincipal) {

    /** Enregistre un fichier exporté (PDF, CSV, DXF, LandXML, fichier projet) : Android demande où. */
    @JavascriptInterface
    fun enregistrerFichier(nom: String, type: String, contenuBase64: String) {
        val contenu = try {
            Base64.getDecoder().decode(contenuBase64)
        } catch (erreur: IllegalArgumentException) {
            ecran.runOnUiThread { ecran.message("Export impossible : fichier mal transmis.") }
            return
        }
        ecran.runOnUiThread { ecran.enregistrerFichier(nom, type, contenu) }
    }

    /** « Envoyer » un fichier exporté : le partage d'Android (mail, WhatsApp, Drive…). */
    @JavascriptInterface
    fun partagerFichier(nom: String, type: String, contenuBase64: String) {
        val contenu = try {
            Base64.getDecoder().decode(contenuBase64)
        } catch (erreur: IllegalArgumentException) {
            ecran.runOnUiThread { ecran.message("Envoi impossible : fichier mal transmis.") }
            return
        }
        ecran.runOnUiThread { ecran.partagerFichier(nom, type, contenu) }
    }

    /** Envoi par mail (0.79.0) : comme partagerFichier, avec l'adresse du destinataire déjà remplie. */
    @JavascriptInterface
    fun partagerFichierMail(nom: String, type: String, contenuBase64: String, adresse: String) {
        val contenu = try {
            Base64.getDecoder().decode(contenuBase64)
        } catch (erreur: IllegalArgumentException) {
            ecran.runOnUiThread { ecran.message("Envoi impossible : fichier mal transmis.") }
            return
        }
        ecran.runOnUiThread { ecran.partagerFichier(nom, type, contenu, adresse) }
    }

    /** 0.433.0 : envoi par mail avec l'objet et le message préparés par Topo (affaire, projet, utilisateur, appareil). */
    @JavascriptInterface
    fun partagerFichierMailTexte(nom: String, type: String, contenuBase64: String, adresse: String, objet: String, message: String) {
        val contenu = try {
            Base64.getDecoder().decode(contenuBase64)
        } catch (erreur: IllegalArgumentException) {
            ecran.runOnUiThread { ecran.message("Envoi impossible : fichier mal transmis.") }
            return
        }
        ecran.runOnUiThread { ecran.partagerFichier(nom, type, contenu, adresse, objet, message) }
    }

    // --- Récepteur Emlid (Bluetooth) ---

    /** Montre la liste des appareils Bluetooth appairés, puis se connecte à celui choisi. */
    @JavascriptInterface
    fun choisirRecepteur() {
        ecran.runOnUiThread { ecran.choisirRecepteur() }
    }

    /** Se reconnecte au dernier récepteur choisi (ou demande lequel). */
    @JavascriptInterface
    fun reconnecterRecepteur() {
        ecran.runOnUiThread { ecran.reconnecterRecepteur() }
    }

    /** Coupe la connexion au récepteur. */
    @JavascriptInterface
    fun deconnecterRecepteur() {
        ecran.runOnUiThread { ecran.deconnecterRecepteur() }
    }

    // --- Laser Leica DISTO (BLE, Test laser, 0.270.0) ---

    /** Cherche les lasers DISTO, montre la liste et se connecte à celui choisi. */
    @JavascriptInterface
    fun choisirLaser() {
        ecran.runOnUiThread { ecran.choisirLaser() }
    }

    /** Coupe la connexion au laser. */
    @JavascriptInterface
    fun deconnecterLaser() {
        ecran.runOnUiThread { ecran.deconnecterLaser() }
    }

    /** Déclenche une mesure depuis la tablette (si le laser le permet) : vrai si la commande est partie. */
    @JavascriptInterface
    fun mesurerLaser(): Boolean = ecran.laser.mesurer()

    /** État du laser : deconnecte, recherche, connexion, connecte. */
    @JavascriptInterface
    fun etatLaser(): String = ecran.laser.etat

    /** Journal NMEA (0.82.0) : enregistre tout ce que le RX2 envoie pendant "secondes" (5 à 300). */
    @JavascriptInterface
    fun demarrerJournalNmea(secondes: Int) {
        ecran.recepteur.demarrerJournal(secondes.coerceIn(5, 300) * 1000L)
    }

    /** Journal NMEA : le texte enregistré (une ligne reçue par ligne). */
    @JavascriptInterface
    fun lireJournalNmea(): String = ecran.recepteur.lireJournal()

    /** Essai à 2 récepteurs : choisit le 2e RX2 et s'y connecte. */
    @JavascriptInterface
    fun choisirRecepteur2() {
        ecran.runOnUiThread { ecran.choisirRecepteur2() }
    }

    /** Essai à 2 récepteurs : coupe le 2e RX2. */
    @JavascriptInterface
    fun deconnecterRecepteur2() {
        ecran.runOnUiThread { ecran.deconnecterRecepteur2() }
    }

    /**
     * Point à prendre maintenant, en MN95 / RAN95 (texte JSON, voir EtatRecepteur.pointEnJson) :
     * refusé si le RTK n'est pas fixe ou si l'inclinaison n'est pas prête.
     */
    @JavascriptInterface
    fun prendrePoint(): String = ecran.recepteur.pointEnJson()

    // --- Corrections RTK par internet (swipos), sans Emlid Flow ---

    /** Réglages enregistrés (texte JSON, sans le mot de passe), voir EcranPrincipal.reglagesCorrectionsJson. */
    @JavascriptInterface
    fun lireReglagesCorrections(): String = ecran.reglagesCorrectionsJson()

    /** Démarre les corrections avec ces réglages (texte JSON) et les enregistre sur la tablette. */
    @JavascriptInterface
    fun demarrerCorrections(reglagesJson: String) {
        ecran.runOnUiThread { ecran.demarrerCorrections(reglagesJson) }
    }

    /** Arrête les corrections. */
    @JavascriptInterface
    fun arreterCorrections() {
        ecran.runOnUiThread { ecran.arreterCorrections() }
    }

    // --- Essai à 2 récepteurs : corrections du 2e (copie du 1er, ou sa propre connexion NTRIP) ---

    /** Réglages NTRIP du 2e récepteur (texte JSON, sans le mot de passe). */
    @JavascriptInterface
    fun lireReglagesCorrections2(): String = ecran.reglagesCorrectionsJson(2)

    /** Démarre la 2e connexion NTRIP avec ces réglages et les enregistre sur la tablette. */
    @JavascriptInterface
    fun demarrerCorrections2(reglagesJson: String) {
        ecran.runOnUiThread { ecran.demarrerCorrections(reglagesJson, 2) }
    }

    /** Arrête la 2e connexion NTRIP. */
    @JavascriptInterface
    fun arreterCorrections2() {
        ecran.runOnUiThread { ecran.arreterCorrections(2) }
    }

    /** 'copie' (copie des corrections du 1er) ou 'ntrip' (2e connexion). */
    @JavascriptInterface
    fun choisirModeCorrections2(mode: String) {
        ecran.runOnUiThread { ecran.choisirModeCorrections2(mode) }
    }

    // --- Google Drive (partage des projets) ---

    /**
     * Demande un jeton d'accès à Google Drive ; la réponse arrive par window.recevoirJetonDrive.
     * [renouveler] : le jeton précédent a été refusé (Google en redonne un valable).
     */
    @JavascriptInterface
    fun demanderJetonDrive(renouveler: Boolean) {
        ecran.runOnUiThread { ecran.demanderJetonDrive() }
    }

    /** Ferme l'appli (bouton ✕ de l'en-tête, après confirmation dans la page). */
    @JavascriptInterface
    fun fermerAppli() {
        ecran.runOnUiThread { ecran.finishAndRemoveTask() }
    }

    /** 0.415.0 (demande n° 74) : réduit l'appli sans la fermer (comme le bouton rond de la tablette). */
    @JavascriptInterface
    fun reduireAppli() {
        ecran.runOnUiThread { ecran.moveTaskToBack(true) }
    }

    /** Modèle de l'appareil (« Crosscall Core-T4 »), proposé comme nom de l'appareil. */
    @JavascriptInterface
    fun modeleAppareil(): String = "${android.os.Build.MANUFACTURER} ${android.os.Build.MODEL}".trim()

    /** La touche « volume − » prend le point (vrai) ou redevient le volume (faux). */
    @JavascriptInterface
    fun activerToucheVolume(actif: Boolean) {
        ecran.activerToucheVolume(actif)
    }

    /**
     * Partage d'écran (0.136.1) : ouvre AnyDesk (com.anydesk.anydeskandroid) pour que le bureau voie
     * l'écran de la tablette et prenne la main. Pas installé : la fiche de Google Play s'ouvre.
     */
    @JavascriptInterface
    fun ouvrirAnydesk() {
        ecran.runOnUiThread {
            val paquet = "com.anydesk.anydeskandroid"
            try {
                val ouverture = ecran.packageManager.getLaunchIntentForPackage(paquet)
                if (ouverture != null) {
                    ecran.startActivity(ouverture)
                } else {
                    ecran.message("AnyDesk n'est pas installé : installation proposée.")
                    ecran.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$paquet")))
                }
            } catch (erreur: Exception) {
                ecran.message("Impossible d'ouvrir AnyDesk : ${erreur.message ?: "erreur inconnue"}")
            }
        }
    }

    /**
     * Vibration (0.90.0) : durées en millisecondes séparées par des virgules, vibration et pause
     * l'une après l'autre (ex. "60" ou "80,80,80"). Plus sûr que navigator.vibrate, refusé par la
     * page quand le point est pris par la touche volume −.
     */
    @JavascriptInterface
    fun vibrer(motif: String) {
        val durees = motif.split(",").mapNotNull { it.trim().toLongOrNull() }.filter { it in 0..2000 }
        if (durees.isEmpty()) return
        val vibreur = if (Build.VERSION.SDK_INT >= 31) {
            (ecran.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            ecran.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
        if (vibreur == null || !vibreur.hasVibrator()) return
        // Le motif d'Android commence par une pause : 0 ms, puis vibration, pause, vibration…
        vibreur.vibrate(VibrationEffect.createWaveform(longArrayOf(0L) + durees.toLongArray(), -1))
    }

    /**
     * Cadastre (0.112.5) : lit une adresse internet pour la page, sans la protection CORS du
     * navigateur (le service RDPPF de Vaud n'autorise pas les autres sites). Seulement en https et
     * vers les services du cadastre (liste HOTES_CADASTRE). Réponse par
     * window.recevoirAdresse(numero, { ok, statut, texte } ou { erreur }).
     */
    @JavascriptInterface
    fun lireAdresse(numero: Int, adresse: String) {
        Thread {
            val reponse = JSONObject()
            try {
                val url = URL(adresse)
                if (url.protocol != "https" || HOTES_CADASTRE.none { url.host == it || url.host.endsWith(".$it") }) {
                    throw IllegalArgumentException("adresse non autorisée : ${url.host}")
                }
                val connexion = url.openConnection() as HttpURLConnection
                connexion.connectTimeout = 20000
                connexion.readTimeout = 45000
                connexion.setRequestProperty("Accept", "application/json, application/xml, text/xml, */*")
                val statut = connexion.responseCode
                val flux = if (statut in 200..299) connexion.inputStream else connexion.errorStream
                val octets = flux?.use { it.readBytes() } ?: ByteArray(0)
                connexion.disconnect()
                if (octets.size > 20_000_000) throw IllegalStateException("réponse trop grande")
                reponse.put("ok", statut in 200..299).put("statut", statut).put("texte", String(octets, Charsets.UTF_8))
            } catch (erreur: Exception) {
                reponse.put("erreur", erreur.message ?: erreur.javaClass.simpleName)
            }
            ecran.envoyerALaPage("window.recevoirAdresse && window.recevoirAdresse($numero, $reponse)")
        }.start()
    }

    private companion object {
        val HOTES_CADASTRE = listOf("rdppf.vd.ch", "geodienste.ch")
    }
}
