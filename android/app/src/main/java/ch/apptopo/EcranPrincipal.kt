package ch.apptopo

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.view.KeyEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast
import android.content.IntentSender
import ch.apptopo.noyau.ntrip.ReglagesNtrip
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Activité unique de l'appli. Elle affiche l'appli web (la même que sur GitHub Pages, rangée
 * dans l'APK) dans une WebView (fenêtre de navigateur intégrée), et fait pour elle ce qu'un
 * navigateur fait d'habitude : choisir des fichiers, prendre des photos, enregistrer les exports,
 * afficher les questions (« Supprimer… ? »). Elle garde aussi la connexion Bluetooth au
 * récepteur Emlid et envoie son état à la page 5 fois par seconde.
 */
class EcranPrincipal : Activity() {

    val recepteur = EtatRecepteur()
    // Essai à 2 récepteurs (mode Confirmé) : un 2e RX2, connecté à part ; il reçoit les mêmes corrections.
    val recepteur2 = EtatRecepteur()
    private val minuterie = Handler(Looper.getMainLooper())
    private var pageChargee = false

    // Vrai quand la touche « volume − » prend le point (onglet Terrain, mode Lever : voir la page).
    @Volatile private var toucheVolumePourPoint = false

    // Laser Leica DISTO en Bluetooth basse consommation (Test laser, 0.270.0).
    val laser by lazy { LaserBle(this) { script -> runOnUiThread { if (pageChargee) page.evaluateJavascript(script, null) } } }

    // Action à refaire quand l'utilisateur aura accepté la permission Bluetooth.
    private var apresPermission: (() -> Unit)? = null

    // GPS de la tablette : se localiser sur le plan sans RX2 (permission demandée une fois par lancement).
    private val positionTablette by lazy { PositionTablette(this) }
    private var localisationDemandee = false

    private lateinit var page: WebView
    private val serveur by lazy { ServeurAppli(assets) }

    // Réponse attendue par la page quand elle a demandé des fichiers (bouton « Importer », photos…).
    private var fichiersDemandes: ValueCallback<Array<Uri>>? = null

    // Photo en cours avec l'appareil photo (emplacement réservé dans la galerie).
    private var photoPrise: Uri? = null

    // Contenu en attente d'être écrit dans le fichier choisi par l'utilisateur (export).
    private var contenuAEnregistrer: ByteArray? = null

    @SuppressLint("SetJavaScriptEnabled") // l'appli web a besoin de JavaScript ; elle vient de l'APK
    override fun onCreate(etat: Bundle?) {
        super.onCreate(etat)
        page = WebView(this)
        page.settings.javaScriptEnabled = true
        page.settings.domStorageEnabled = true
        page.settings.allowFileAccess = false
        // Taille du texte fixe : la « taille de police » d'Android agrandissait tout le texte de l'appli
        // (noms de la barre du bas coupés sur téléphone). L'appli a ses propres tailles (réglages ⚙).
        page.settings.textZoom = 100
        page.webViewClient = ClientNavigation()
        page.webChromeClient = ClientPage()
        page.addJavascriptInterface(PontAndroid(this), "AppliAndroid")

        val cadre = FrameLayout(this)
        cadre.addView(page)
        garderHorsDesBarres(cadre)
        setContentView(cadre)
        page.loadUrl(ServeurAppli.ADRESSE_ACCUEIL)
        // Essai à 2 récepteurs : le 2e reçoit une copie des corrections du 1er, ou a sa propre connexion.
        appliquerModeCorrections2()
        // Corrections par internet laissées en marche la dernière fois : on les reprend.
        if (preferencesCorrections().getBoolean(CLE_CORRECTIONS_ACTIVES, false)) reglagesCorrections()?.let { recepteur.corrections.demarrer(it) }
    }

    override fun onResume() {
        super.onResume()
        // 0.163.0 : retour au premier plan : la page repart ; si tout avait été coupé (plus de 5 min), on reconnecte.
        minuterie.removeCallbacks(couperEnArrierePlan)
        page.onResume()
        page.resumeTimers()
        minuterie.post(envoyerEtat)
        if (toutCoupe) reprendreApresCoupure()
    }

    override fun onPause() {
        super.onPause()
        minuterie.removeCallbacks(envoyerEtat)
        positionTablette.arreter()
        // 0.163.0 (batterie, demande du 09.11) : en arrière-plan, la page web est mise en pause tout de suite ;
        // après 5 minutes, Bluetooth et corrections sont coupés aussi (ils reprennent au retour).
        page.onPause()
        page.pauseTimers()
        minuterie.removeCallbacks(couperEnArrierePlan)
        minuterie.postDelayed(couperEnArrierePlan, DELAI_COUPURE_ARRIERE_PLAN_MS)
    }

    // Batterie : état d'avant la coupure de l'arrière-plan, pour tout remettre au retour.
    private var toutCoupe = false
    private var recepteur1Coupe = false
    private var recepteur2Coupe = false
    private var corrections1Coupees = false
    private var corrections2Coupees = false

    private val couperEnArrierePlan = Runnable {
        if (isFinishing || toutCoupe) return@Runnable
        recepteur1Coupe = recepteur.connecte
        recepteur2Coupe = recepteur2.connecte
        corrections1Coupees = preferencesCorrections(1).getBoolean(CLE_CORRECTIONS_ACTIVES, false)
        corrections2Coupees = preferencesCorrections(2).getBoolean(CLE_CORRECTIONS_ACTIVES, false)
        recepteur.corrections.arreter()
        recepteur2.corrections.arreter()
        recepteur.bluetooth.deconnecter()
        recepteur2.bluetooth.deconnecter()
        recepteur.oublier("en pause (appli en arrière-plan)")
        recepteur2.oublier("en pause (appli en arrière-plan)")
        toutCoupe = true
    }

    /** Retour après une coupure de l'arrière-plan : récepteurs et corrections comme avant. */
    private fun reprendreApresCoupure() {
        toutCoupe = false
        if (recepteur1Coupe) reconnecterRecepteur()
        if (recepteur2Coupe) reconnecterRecepteur2()
        if (corrections1Coupees) reglagesCorrections()?.let { recepteur.corrections.demarrer(it) }
        if (corrections2Coupees && modeCorrections2() == "ntrip") reglagesCorrections(2)?.let { recepteur2.corrections.demarrer(it) }
    }

    /** Reconnecte le 2e récepteur (essai à 2 récepteurs) à son dernier appareil. */
    private fun reconnecterRecepteur2() {
        val adresse = preferences().getString(CLE_DERNIER_RECEPTEUR_2, null) ?: return
        val adaptateur = adaptateurBluetooth { reconnecterRecepteur2() } ?: return
        try {
            recepteur2.bluetooth.connecter(adaptateur.getRemoteDevice(adresse))
        } catch (erreur: IllegalArgumentException) {
            // Appareil introuvable : on laisse le 2e récepteur non connecté.
        }
    }

    override fun onDestroy() {
        recepteur.corrections.arreter()
        recepteur2.corrections.arreter()
        recepteur.bluetooth.deconnecter()
        recepteur2.bluetooth.deconnecter()
        laser.deconnecter(dire = false)
        page.destroy()
        super.onDestroy()
    }

    /**
     * Envoie l'état du récepteur à la page, 5 fois par seconde (comme le GGA du RX2) (fonction window.recevoirEtatRecepteur,
     * voir src/android/pont.js). Pendant la connexion, l'écran reste allumé.
     */
    private val envoyerEtat = object : Runnable {
        override fun run() {
            if (pageChargee) {
                val etat = recepteur.enJson(nomDernierRecepteur())
                page.evaluateJavascript("window.recevoirEtatRecepteur && window.recevoirEtatRecepteur($etat)", null)
                // 2e récepteur (essai) : son état à part, seulement s'il est connecté ou vient de l'être.
                val etat2 = recepteur2.enJson(preferences().getString(CLE_NOM_RECEPTEUR_2, null))
                val mode2 = JSONObject.quote(modeCorrections2())
                page.evaluateJavascript("window.recevoirEtatRecepteur2 && window.recevoirEtatRecepteur2($etat2, $mode2)", null)
                // Sans RX2 connecté : la position du GPS de la tablette (pour se localiser seulement).
                if (recepteur.connecte) positionTablette.arreter() // le RX2 suffit (et la batterie dure plus)
                val tablette = if (recepteur.connecte) "null" else gpsTablette()
                page.evaluateJavascript("window.recevoirPositionTablette && window.recevoirPositionTablette($tablette)", null)
            }
            if (recepteur.connecte || recepteur2.connecte) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            minuterie.postDelayed(this, 200)
        }
    }

    /** Demandé par la page : la touche « volume − » prend le point (ou redevient le volume). */
    fun activerToucheVolume(actif: Boolean) {
        toucheVolumePourPoint = actif
    }

    /**
     * Touche « volume − » pendant le levé : elle prend le point comme le bouton PRENDRE LE POINT
     * (la page fait les mêmes vérifications) et le volume ne change pas. Sinon, rien ne change.
     */
    override fun dispatchKeyEvent(evenement: KeyEvent): Boolean {
        if (toucheVolumePourPoint && evenement.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (evenement.action == KeyEvent.ACTION_DOWN && evenement.repeatCount == 0) {
                page.evaluateJavascript("window.toucheVolumeBas && window.toucheVolumeBas()", null)
            }
            return true
        }
        return super.dispatchKeyEvent(evenement)
    }

    @Deprecated("Méthode Android classique, suffisante ici")
    override fun onBackPressed() {
        if (page.canGoBack()) {
            page.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    /**
     * Depuis Android 15, l'appli dessine aussi sous la barre d'état et la barre du bas :
     * on garde l'appli web en dehors (et au-dessus du clavier).
     */
    private fun garderHorsDesBarres(cadre: View) {
        if (Build.VERSION.SDK_INT < 35) return
        cadre.setOnApplyWindowInsetsListener { vue, encarts ->
            val marges = encarts.getInsets(
                WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime(),
            )
            vue.setPadding(marges.left, marges.top, marges.right, marges.bottom)
            WindowInsets.CONSUMED
        }
    }

    fun message(texte: String) {
        Toast.makeText(this, texte, Toast.LENGTH_LONG).show()
    }

    // =====================================================================
    // Pages : l'appli dans l'APK, les liens vers d'autres sites dans le navigateur
    // =====================================================================

    private inner class ClientNavigation : WebViewClient() {
        override fun onPageFinished(vue: WebView, adresse: String) {
            pageChargee = true
        }

        override fun shouldInterceptRequest(vue: WebView, demande: WebResourceRequest) = serveur.repondre(demande.url)

        override fun shouldOverrideUrlLoading(vue: WebView, demande: WebResourceRequest): Boolean {
            if (demande.url.host == ServeurAppli.HOTE) return false
            try {
                startActivity(Intent(Intent.ACTION_VIEW, demande.url))
            } catch (erreur: ActivityNotFoundException) {
                message("Impossible d'ouvrir ${demande.url}")
            }
            return true
        }
    }

    // =====================================================================
    // Questions de la page (alert, confirm, prompt) et choix de fichiers
    // =====================================================================

    private inner class ClientPage : WebChromeClient() {
        override fun onJsAlert(vue: WebView, adresse: String, texte: String, reponse: JsResult): Boolean {
            AlertDialog.Builder(this@EcranPrincipal)
                .setMessage(texte)
                .setPositiveButton("OK") { _, _ -> reponse.confirm() }
                .setOnCancelListener { reponse.confirm() }
                .show()
            return true
        }

        override fun onJsConfirm(vue: WebView, adresse: String, texte: String, reponse: JsResult): Boolean {
            AlertDialog.Builder(this@EcranPrincipal)
                .setMessage(texte)
                .setPositiveButton("OK") { _, _ -> reponse.confirm() }
                .setNegativeButton("Annuler") { _, _ -> reponse.cancel() }
                .setOnCancelListener { reponse.cancel() }
                .show()
            return true
        }

        override fun onJsPrompt(vue: WebView, adresse: String, texte: String, valeur: String?, reponse: JsPromptResult): Boolean {
            val champ = EditText(this@EcranPrincipal).apply {
                setText(valeur.orEmpty())
                setSingleLine()
                selectAll()
            }
            AlertDialog.Builder(this@EcranPrincipal)
                .setMessage(texte)
                .setView(champ)
                .setPositiveButton("OK") { _, _ -> reponse.confirm(champ.text.toString()) }
                .setNegativeButton("Annuler") { _, _ -> reponse.cancel() }
                .setOnCancelListener { reponse.cancel() }
                .show()
            return true
        }

        override fun onShowFileChooser(vue: WebView, rappel: ValueCallback<Array<Uri>>, choix: FileChooserParams): Boolean {
            fichiersDemandes?.onReceiveValue(null)
            fichiersDemandes = rappel
            val plusieurs = choix.mode == FileChooserParams.MODE_OPEN_MULTIPLE
            // Photos seulement si on ne demande que des images (« image/vnd.dxf » est un plan DXF, pas une photo).
            val types = choix.acceptTypes.filter { it.isNotBlank() }
            val photos = types.isNotEmpty() && types.all { it.startsWith("image/") && it != "image/vnd.dxf" }
            return choisirFichiers(photos, plusieurs)
        }
    }

    /**
     * Demande à Android de choisir des fichiers (Téléchargements, Google Drive…), ou pour des photos :
     * la galerie ou l'appareil photo. La réponse arrive dans [onActivityResult].
     */
    @Suppress("DEPRECATION") // méthode simple et suffisante pour une appli sans bibliothèque
    private fun choisirFichiers(photos: Boolean, plusieurs: Boolean): Boolean {
        val intention = if (photos) {
            val galerie = Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "image/*"
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, plusieurs)
            }
            val appareil = intentionAppareilPhoto()
            Intent.createChooser(galerie, "Ajouter des photos").apply {
                if (appareil != null) putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(appareil))
            }
        } else {
            Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, plusieurs)
            }
        }
        return try {
            startActivityForResult(intention, CODE_CHOISIR)
            true
        } catch (erreur: ActivityNotFoundException) {
            oublierPhotoPrise()
            fichiersDemandes?.onReceiveValue(null)
            fichiersDemandes = null
            message("Aucune appli pour choisir un fichier sur ce téléphone.")
            false
        }
    }

    /** Appareil photo, avec la photo rangée dans la galerie (Images/Topo). Android 10 et plus récent. */
    private fun intentionAppareilPhoto(): Intent? {
        if (Build.VERSION.SDK_INT < 29) return null
        val date = SimpleDateFormat("yyyy-MM-dd_HH'h'mm'm'ss", Locale.ROOT).format(Date())
        val infos = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "topo_$date.jpg")
            put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Topo")
        }
        val emplacement = try {
            contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, infos)
        } catch (erreur: Exception) {
            null
        } ?: return null
        photoPrise = emplacement
        return Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
            putExtra(MediaStore.EXTRA_OUTPUT, emplacement)
            addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        }
    }

    /** Efface l'emplacement réservé dans la galerie si aucune photo n'a été prise. */
    private fun oublierPhotoPrise() {
        val emplacement = photoPrise ?: return
        photoPrise = null
        try {
            contentResolver.delete(emplacement, null, null)
        } catch (erreur: Exception) {
            // Rien de grave : au pire, une image vide reste dans la galerie.
        }
    }

    /** Vrai si la photo a bien été écrite par l'appareil photo (fichier non vide). */
    private fun photoEcrite(emplacement: Uri): Boolean =
        try {
            (contentResolver.openFileDescriptor(emplacement, "r")?.use { it.statSize } ?: 0L) > 0L
        } catch (erreur: Exception) {
            false
        }

    // =====================================================================
    // Récepteur Emlid : permission, choix de l'appareil, connexion (comme Emlid Stock)
    // =====================================================================

    private fun preferences() = getSharedPreferences("reglages", MODE_PRIVATE)

    private fun nomDernierRecepteur(): String? = preferences().getString(CLE_NOM_RECEPTEUR, null)

    fun choisirRecepteur() {
        val adaptateur = adaptateurBluetooth { choisirRecepteur() } ?: return
        @SuppressLint("MissingPermission")
        val appareils: List<BluetoothDevice> = adaptateur.bondedDevices?.toList().orEmpty()
        if (appareils.isEmpty()) {
            AlertDialog.Builder(this)
                .setTitle("Aucun appareil appairé")
                .setMessage("Appairez d'abord le récepteur GNSS dans les réglages Bluetooth du téléphone, puis revenez ici.")
                .setPositiveButton("OK", null)
                .show()
            return
        }
        @SuppressLint("MissingPermission")
        val noms = appareils.map { "${it.name ?: "(sans nom)"}\n${it.address}" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Choisir le récepteur")
            .setItems(noms) { _, numero ->
                val appareil = appareils[numero]
                @SuppressLint("MissingPermission")
                val nom = appareil.name ?: appareil.address
                preferences().edit()
                    .putString(CLE_DERNIER_RECEPTEUR, appareil.address)
                    .putString(CLE_NOM_RECEPTEUR, nom)
                    .apply()
                recepteur.bluetooth.connecter(appareil)
            }
            .setNegativeButton("Annuler", null)
            .show()
    }

    fun reconnecterRecepteur() {
        val adresse = preferences().getString(CLE_DERNIER_RECEPTEUR, null)
        if (adresse == null) {
            choisirRecepteur()
            return
        }
        val adaptateur = adaptateurBluetooth { reconnecterRecepteur() } ?: return
        try {
            recepteur.bluetooth.connecter(adaptateur.getRemoteDevice(adresse))
        } catch (erreur: IllegalArgumentException) {
            choisirRecepteur()
        }
    }

    fun deconnecterRecepteur() {
        recepteur.bluetooth.deconnecter()
        recepteur.oublier("non connecté")
    }

    // --- Laser Leica DISTO (BLE, Test laser) ---

    /**
     * Permissions pour chercher un appareil BLE : « Appareils à proximité » (Android 12 et plus),
     * sinon la localisation (exigée par Android pour une recherche BLE). Manquantes : demandées, puis [ensuite].
     */
    private fun permissionsLaser(ensuite: () -> Unit): Boolean {
        val voulues = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            listOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            listOf(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        val manquantes = voulues.filterNot { aLaPermission(it) }
        if (manquantes.isEmpty()) return true
        apresPermission = ensuite
        requestPermissions(manquantes.toTypedArray(), CODE_PERMISSIONS)
        return false
    }

    /** Cherche les lasers DISTO allumés (6 s), puis montre la liste ; le choisi est connecté. */
    fun choisirLaser() {
        if (!permissionsLaser { choisirLaser() }) return
        val adaptateur = getSystemService(BluetoothManager::class.java)?.adapter
        if (adaptateur == null || !adaptateur.isEnabled) {
            message("Activez le Bluetooth de la tablette.")
            return
        }
        val scanner = adaptateur.bluetoothLeScanner
        if (scanner == null) {
            message("Recherche Bluetooth impossible sur cette tablette.")
            return
        }
        message("Recherche du laser (6 s)… Allume le D510 et son Bluetooth.")
        laser.chercher(scanner) { appareils ->
            if (appareils.isEmpty()) {
                AlertDialog.Builder(this)
                    .setTitle("Aucun laser trouvé")
                    .setMessage("Allume le D510, active son Bluetooth (symbole Bluetooth à l'écran), puis réessaie. Ferme d'abord Chrome ou toute appli encore connectée au laser.")
                    .setPositiveButton("OK", null)
                    .show()
                return@chercher
            }
            @SuppressLint("MissingPermission")
            val noms = appareils.map { "${it.name ?: "(sans nom)"}\n${it.address}" }.toTypedArray()
            AlertDialog.Builder(this)
                .setTitle("Choisir le laser")
                .setItems(noms) { _, numero -> laser.connecter(appareils[numero]) }
                .setNegativeButton("Annuler", null)
                .show()
        }
    }

    fun deconnecterLaser() {
        laser.deconnecter()
    }

    /** Essai à 2 récepteurs : choisit le 2e RX2 dans les appareils appairés et s'y connecte. */
    fun choisirRecepteur2() {
        val adaptateur = adaptateurBluetooth { choisirRecepteur2() } ?: return
        @SuppressLint("MissingPermission")
        val appareils: List<BluetoothDevice> = adaptateur.bondedDevices?.toList().orEmpty()
        if (appareils.isEmpty()) {
            message("Aucun appareil Bluetooth appairé.")
            return
        }
        @SuppressLint("MissingPermission")
        val noms = appareils.map { "${it.name ?: "(sans nom)"}\n${it.address}" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Choisir le 2e récepteur")
            .setItems(noms) { _, numero ->
                val appareil = appareils[numero]
                if (appareil.address == preferences().getString(CLE_DERNIER_RECEPTEUR, null) && recepteur.connecte) {
                    message("C'est déjà le récepteur 1 : choisis l'autre récepteur.")
                    return@setItems
                }
                @SuppressLint("MissingPermission")
                val nom = appareil.name ?: appareil.address
                preferences().edit().putString(CLE_NOM_RECEPTEUR_2, nom).putString(CLE_DERNIER_RECEPTEUR_2, appareil.address).apply()
                recepteur2.bluetooth.connecter(appareil)
            }
            .setNegativeButton("Annuler", null)
            .show()
    }

    /** Essai à 2 récepteurs : coupe le 2e RX2. */
    fun deconnecterRecepteur2() {
        recepteur2.bluetooth.deconnecter()
        recepteur2.oublier("non connecté")
    }

    // =====================================================================
    // Corrections RTK par internet (swipos), sans Emlid Flow
    // Réglages gardés dans les préférences privées de l'appli (sur cette tablette seulement),
    // jamais dans le projet ni dans le fichier projet.
    // =====================================================================

    // Récepteur 1 : préférences « corrections » ; récepteur 2 (essai) : « corrections2 », à part.
    private fun preferencesCorrections(numero: Int = 1) = getSharedPreferences(if (numero == 2) "corrections2" else "corrections", MODE_PRIVATE)

    /** Récepteur (1 ou 2) dont on règle les corrections. */
    private fun recepteurNumero(numero: Int) = if (numero == 2) recepteur2 else recepteur

    /** Réglages enregistrés, ou null s'il n'y en a pas encore. */
    private fun reglagesCorrections(numero: Int = 1): ReglagesNtrip? {
        val p = preferencesCorrections(numero)
        val hote = p.getString("hote", null) ?: return null
        return ReglagesNtrip(
            hote = hote,
            port = p.getInt("port", PORT_NTRIP),
            pointDeMontage = p.getString("pointDeMontage", "") ?: "",
            utilisateur = p.getString("utilisateur", "") ?: "",
            motDePasse = p.getString("motDePasse", "") ?: "",
            messagesEntiers = p.getBoolean("messagesEntiers", false),
        )
    }

    /**
     * Réglages pour la page (texte JSON) : { hote, port, pointDeMontage, utilisateur,
     * motDePasseEnregistre, actives } ; le mot de passe lui-même ne quitte jamais l'appli Android.
     */
    fun reglagesCorrectionsJson(numero: Int = 1): String {
        val r = reglagesCorrections(numero)
        return JSONObject()
            .put("hote", r?.hote ?: "")
            .put("port", r?.port ?: PORT_NTRIP)
            .put("pointDeMontage", r?.pointDeMontage ?: POINT_DE_MONTAGE_PROPOSE)
            .put("utilisateur", r?.utilisateur ?: "")
            .put("motDePasseEnregistre", !r?.motDePasse.isNullOrEmpty())
            .put("messagesEntiers", r?.messagesEntiers ?: false)
            .put("actives", preferencesCorrections(numero).getBoolean(CLE_CORRECTIONS_ACTIVES, false))
            .toString()
    }

    /**
     * Démarre les corrections avec les réglages tapés dans la page ({ hote, port, pointDeMontage,
     * utilisateur, motDePasse } ; mot de passe vide = garder celui enregistré), et les enregistre.
     */
    fun demarrerCorrections(texteJson: String, numero: Int = 1) {
        val lu = try {
            JSONObject(texteJson)
        } catch (erreur: Exception) {
            message("Réglages des corrections illisibles.")
            return
        }
        val ancien = reglagesCorrections(numero)
        val reglages = ReglagesNtrip(
            hote = lu.optString("hote").trim(),
            port = lu.optInt("port", PORT_NTRIP),
            pointDeMontage = lu.optString("pointDeMontage").trim(),
            utilisateur = lu.optString("utilisateur").trim(),
            motDePasse = lu.optString("motDePasse").ifEmpty { ancien?.motDePasse ?: "" },
            // Absent (relance, choix swipos direct) : on garde le réglage enregistré.
            messagesEntiers = lu.optBoolean("messagesEntiers", ancien?.messagesEntiers ?: false),
        )
        preferencesCorrections(numero).edit()
            .putString("hote", reglages.hote)
            .putInt("port", reglages.port)
            .putString("pointDeMontage", reglages.pointDeMontage)
            .putString("utilisateur", reglages.utilisateur)
            .putString("motDePasse", reglages.motDePasse)
            .putBoolean("messagesEntiers", reglages.messagesEntiers)
            .putBoolean(CLE_CORRECTIONS_ACTIVES, true)
            .apply()
        recepteurNumero(numero).corrections.demarrer(reglages)
    }

    /** Arrête les corrections (Emlid Flow peut reprendre la main). */
    fun arreterCorrections(numero: Int = 1) {
        preferencesCorrections(numero).edit().putBoolean(CLE_CORRECTIONS_ACTIVES, false).apply()
        recepteurNumero(numero).corrections.arreter()
    }

    /** Essai à 2 récepteurs : 'copie' (copie des corrections du 1er) ou 'ntrip' (sa propre connexion). */
    fun modeCorrections2(): String = preferencesCorrections(2).getString(CLE_MODE_CORRECTIONS, "copie") ?: "copie"

    /** Change la façon dont le 2e récepteur reçoit ses corrections, et l'applique tout de suite. */
    fun choisirModeCorrections2(mode: String) {
        preferencesCorrections(2).edit().putString(CLE_MODE_CORRECTIONS, if (mode == "ntrip") "ntrip" else "copie").apply()
        appliquerModeCorrections2()
    }

    /**
     * Copie : le 1er récepteur recopie ses corrections vers le 2e (la 2e connexion est arrêtée).
     * 2e connexion : plus de copie ; la connexion du 2e reprend si elle était en marche.
     */
    private fun appliquerModeCorrections2() {
        if (modeCorrections2() == "ntrip") {
            recepteur.copieCorrections = null
            if (preferencesCorrections(2).getBoolean(CLE_CORRECTIONS_ACTIVES, false)) reglagesCorrections(2)?.let { recepteur2.corrections.demarrer(it) }
        } else {
            recepteur2.corrections.arreter()
            recepteur.copieCorrections = { octets -> recepteur2.bluetooth.ecrire(octets) }
        }
    }

    /**
     * Position du GPS de la tablette (texte JSON, ou "null") : l'écoute démarre au premier besoin ;
     * sans la permission, on la demande une fois par lancement de l'appli.
     */
    private fun gpsTablette(): String {
        val accordee = aLaPermission(Manifest.permission.ACCESS_FINE_LOCATION) || aLaPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
        if (!accordee) {
            if (!localisationDemandee) {
                localisationDemandee = true
                requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), CODE_LOCALISATION)
            }
            return "null"
        }
        positionTablette.demarrer()
        return positionTablette.enJson()
    }

    private fun aLaPermission(permission: String) =
        checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    /**
     * Renvoie l'adaptateur Bluetooth prêt à l'emploi, ou null (avec un message) s'il ne l'est pas.
     * Sans la permission (Android 12 et plus), on la demande, puis on refait [ensuite].
     */
    private fun adaptateurBluetooth(ensuite: () -> Unit): BluetoothAdapter? {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !aLaPermission(Manifest.permission.BLUETOOTH_CONNECT)) {
            apresPermission = ensuite
            requestPermissions(arrayOf(Manifest.permission.BLUETOOTH_CONNECT), CODE_PERMISSIONS)
            return null
        }
        val adaptateur = getSystemService(BluetoothManager::class.java)?.adapter
        if (adaptateur == null) {
            message("Ce téléphone n'a pas de Bluetooth.")
            return null
        }
        if (!adaptateur.isEnabled) {
            message("Activez le Bluetooth du téléphone.")
            return null
        }
        return adaptateur
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, resultats: IntArray) {
        super.onRequestPermissionsResult(code, permissions, resultats)
        if (code == CODE_LOCALISATION) {
            // Refus : pas de position sans RX2 (rien d'autre ne change).
            if (resultats.none { it == PackageManager.PERMISSION_GRANTED }) message("Sans la localisation, le plan ne montre ta position qu'avec le récepteur GNSS.")
            return
        }
        if (code != CODE_PERMISSIONS) return
        val action = apresPermission
        apresPermission = null
        if (resultats.isNotEmpty() && resultats.all { it == PackageManager.PERMISSION_GRANTED }) {
            action?.invoke()
        } else {
            message("Sans la permission « Appareils à proximité », l'appli ne peut pas lire le récepteur.")
        }
    }

    // =====================================================================
    // Exports
    // =====================================================================

    /** Demande où enregistrer le fichier (Téléchargements, Google Drive…), puis y écrit [contenu]. */
    @Suppress("DEPRECATION")
    /**
     * « Envoyer » : le fichier est écrit dans le cache (dossier « partage », vidé avant), puis le
     * partage d'Android s'ouvre ; l'appli choisie a le droit de le lire (voir FichiersPartages).
     */
    fun partagerFichier(nom: String, type: String, contenu: ByteArray, adresse: String? = null, objet: String? = null, message: String? = null) {
        // Nom sans dossier ni caractère gênant (il sert d'adresse au fichier).
        val nomPropre = nom.replace(Regex("[^\\w.\\- ]"), "_").ifBlank { "export" }
        val dossier = FichiersPartages.dossier(this)
        dossier.deleteRecursively()
        dossier.mkdirs()
        java.io.File(dossier, nomPropre).writeBytes(contenu)
        val envoi = Intent(Intent.ACTION_SEND).apply {
            this.type = type.substringBefore(';').trim().ifEmpty { "application/octet-stream" }
            putExtra(Intent.EXTRA_STREAM, FichiersPartages.adresse(this@EcranPrincipal, nomPropre))
            // 0.433.0 : objet et message préparés par Topo (sinon le nom du fichier).
            putExtra(Intent.EXTRA_SUBJECT, objet?.takeIf { it.isNotBlank() } ?: nomPropre)
            if (!message.isNullOrBlank()) putExtra(Intent.EXTRA_TEXT, message)
            // Envoi par mail (0.79.0) : l'adresse choisie dans la liste partagée, déjà remplie.
            if (!adresse.isNullOrBlank()) putExtra(Intent.EXTRA_EMAIL, arrayOf(adresse))
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            startActivity(Intent.createChooser(envoi, "Envoyer $nomPropre"))
        } catch (erreur: ActivityNotFoundException) {
            message("Aucune appli pour envoyer ce fichier.")
        }
    }

    fun enregistrerFichier(nom: String, type: String, contenu: ByteArray) {
        contenuAEnregistrer = contenu
        val intention = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            // « text/csv;charset=utf-8 » -> « text/csv »
            this.type = type.substringBefore(';').trim().ifEmpty { "application/octet-stream" }
            putExtra(Intent.EXTRA_TITLE, nom)
        }
        try {
            startActivityForResult(intention, CODE_ENREGISTRER)
        } catch (erreur: ActivityNotFoundException) {
            contenuAEnregistrer = null
            message("Aucune appli pour enregistrer un fichier sur ce téléphone.")
        }
    }

    @Deprecated("Méthode Android classique, suffisante ici")
    override fun onActivityResult(code: Int, resultat: Int, donnees: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(code, resultat, donnees)
        when (code) {
            CODE_CHOISIR -> rendreFichiersChoisis(resultat, donnees)
            CODE_ENREGISTRER -> ecrireFichierExporte(resultat, donnees)
            CODE_DRIVE -> finirAutorisationDrive(resultat, donnees)
        }
    }

    // =====================================================================
    // Google Drive (partage des projets) : autorisation du compte Google de l'appli
    // =====================================================================

    /**
     * Demande un jeton d'accès à Google Drive (seulement les fichiers créés par l'appli). La
     * première fois, Google montre une fenêtre (choix du compte, accord) ; ensuite, le jeton
     * arrive directement. Réponse à la page par window.recevoirJetonDrive({ ok, jeton } ou { ok: false, raison }).
     */
    fun demanderJetonDrive() {
        val demande = AuthorizationRequest.builder()
            .setRequestedScopes(listOf(Scope(PORTEE_DRIVE)))
            .build()
        Identity.getAuthorizationClient(this).authorize(demande)
            .addOnSuccessListener { resultat ->
                val fenetre = resultat.pendingIntent
                if (resultat.hasResolution() && fenetre != null) {
                    try {
                        @Suppress("DEPRECATION")
                        startIntentSenderForResult(fenetre.intentSender, CODE_DRIVE, null, 0, 0, 0)
                    } catch (erreur: IntentSender.SendIntentException) {
                        envoyerJetonDrive(null, "fenêtre de connexion Google impossible à ouvrir")
                    }
                } else {
                    envoyerJetonDrive(resultat.accessToken, "aucun jeton reçu de Google")
                }
            }
            .addOnFailureListener { erreur -> envoyerJetonDrive(null, texteErreurGoogle(erreur)) }
    }

    /** Réponse de la fenêtre de connexion Google. */
    private fun finirAutorisationDrive(resultat: Int, donnees: Intent?) {
        if (resultat != RESULT_OK) {
            envoyerJetonDrive(null, "connexion Google annulée")
            return
        }
        try {
            val autorisation = Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(donnees)
            envoyerJetonDrive(autorisation.accessToken, "aucun jeton reçu de Google")
        } catch (erreur: ApiException) {
            envoyerJetonDrive(null, texteErreurGoogle(erreur))
        }
    }

    /** Exécute un petit script dans la page (réponse d'une demande faite par l'appli Android). */
    fun envoyerALaPage(script: String) {
        runOnUiThread { page.evaluateJavascript(script, null) }
    }

    /** Envoie le jeton (ou la raison de l'échec) à la page. */
    private fun envoyerJetonDrive(jeton: String?, raisonSiAbsent: String) {
        val reponse = if (jeton != null) JSONObject().put("ok", true).put("jeton", jeton)
        else JSONObject().put("ok", false).put("raison", raisonSiAbsent)
        runOnUiThread { page.evaluateJavascript("window.recevoirJetonDrive && window.recevoirJetonDrive($reponse)", null) }
    }

    private fun texteErreurGoogle(erreur: Exception): String {
        val code = (erreur as? ApiException)?.statusCode
        return "connexion Google impossible${code?.let { " (code $it)" } ?: ""} : ${erreur.message ?: "erreur inconnue"}"
    }

    /** Donne à la page les fichiers choisis (ou rien si l'utilisateur a annulé). */
    private fun rendreFichiersChoisis(resultat: Int, donnees: Intent?) {
        val rappel = fichiersDemandes
        fichiersDemandes = null
        val photo = photoPrise
        var choisis: Array<Uri>? = null
        if (resultat == RESULT_OK) {
            val plusieurs = donnees?.clipData
            val un = donnees?.data
            choisis = when {
                plusieurs != null && plusieurs.itemCount > 0 -> Array(plusieurs.itemCount) { plusieurs.getItemAt(it).uri }
                un != null -> arrayOf(un)
                photo != null && photoEcrite(photo) -> arrayOf(photo)
                else -> null
            }
        }
        if (photo != null && choisis?.contains(photo) == true) photoPrise = null else oublierPhotoPrise()
        rappel?.onReceiveValue(choisis)
    }

    private fun ecrireFichierExporte(resultat: Int, donnees: Intent?) {
        val contenu = contenuAEnregistrer
        contenuAEnregistrer = null
        val adresse = donnees?.data
        if (resultat != RESULT_OK || adresse == null || contenu == null) return
        try {
            val flux = contentResolver.openOutputStream(adresse) ?: error("fichier impossible à ouvrir")
            flux.use { it.write(contenu) }
            message("Fichier enregistré.")
        } catch (erreur: Exception) {
            message("Échec de l'enregistrement : ${erreur.message}")
        }
    }

    companion object {
        private const val CODE_CHOISIR = 1
        private const val CODE_ENREGISTRER = 2
        private const val CODE_PERMISSIONS = 3
        private const val CODE_LOCALISATION = 7
        private const val CODE_DRIVE = 4

        // Accès à Google Drive : seulement les fichiers créés par l'appli.
        private const val PORTEE_DRIVE = "https://www.googleapis.com/auth/drive.file"
        private const val CLE_DERNIER_RECEPTEUR = "dernier_recepteur"
        private const val CLE_DERNIER_RECEPTEUR_2 = "dernier_recepteur_2"
        /** Après ce temps en arrière-plan, Bluetooth et corrections sont coupés (batterie, 0.163.0). */
        private const val DELAI_COUPURE_ARRIERE_PLAN_MS = 5 * 60 * 1000L
        private const val CLE_NOM_RECEPTEUR = "nom_dernier_recepteur"
        private const val CLE_NOM_RECEPTEUR_2 = "nom_recepteur_2"
        private const val CLE_MODE_CORRECTIONS = "mode"
        private const val CLE_CORRECTIONS_ACTIVES = "actives"

        // Port habituel des serveurs NTRIP, et point de montage swipos de l'utilisateur (à vérifier dans Emlid Flow).
        private const val PORT_NTRIP = 2101
        private const val POINT_DE_MONTAGE_PROPOSE = "MSM_GISGEO_LV95LHN95"
    }
}
