using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Collections.Generic;
using System.Runtime.InteropServices;

namespace Topo
{
    // Boutons de la tablette Windows (0.266.0, demande du 17.11 ; 0.448.0, n° 122 : n'importe quel bouton, action au choix).
    // Actions : « programme-suivant » (Alt+Tab), « programme-precedent » (Alt+Maj+Tab), « enreg » (comme la touche Vol − de
    // Topo Android : prend ou enregistre le point, seulement quand Topo est devant et que la page attend la touche ; sinon le
    // bouton fait ce qu'il fait d'habitude, ex. Entrée dans un champ).
    //
    // Les boutons de chaque tablette envoient des codes différents : on les « apprend » depuis Réglages (le prochain bouton
    // appuyé est retenu). Écoute des touches de toute la tablette par un crochet clavier bas niveau (WH_KEYBOARD_LL), tant que
    // Topo est ouvert ; une touche apprise est avalée (Windows ne la voit plus).
    // Réglage « boutons_tablette » : « code=action;code=action » (les anciens bouton_plus_vk / bouton_moins_vk sont repris).
    public class BoutonsTablette : IDisposable
    {
        const int WH_KEYBOARD_LL = 13;
        const int WM_KEYDOWN = 0x0100, WM_KEYUP = 0x0101, WM_SYSKEYDOWN = 0x0104, WM_SYSKEYUP = 0x0105;
        const int LLKHF_INJECTED = 0x10;
        const ushort VK_TAB = 0x09, VK_SHIFT = 0x10, VK_MENU = 0x12;
        const uint KEYEVENTF_KEYUP = 0x0002;
        const int INPUT_KEYBOARD = 1;

        [StructLayout(LayoutKind.Sequential)]
        struct KBDLLHOOKSTRUCT { public int vkCode; public int scanCode; public int flags; public int time; public IntPtr dwExtraInfo; }

        [StructLayout(LayoutKind.Sequential)]
        struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }

        [StructLayout(LayoutKind.Sequential)]
        struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }

        // INPUT : type + union (souris / clavier) ; la souris est le plus grand membre et donne la bonne taille en 32 et 64 bits
        // (Windows refuse SendInput si la taille annoncée n'est pas exacte).
        [StructLayout(LayoutKind.Explicit)]
        struct UNION_INPUT { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }

        [StructLayout(LayoutKind.Sequential)]
        struct INPUT { public int type; public UNION_INPUT u; }

        delegate IntPtr ProcClavier(int nCode, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll", SetLastError = true)]
        static extern IntPtr SetWindowsHookEx(int idHook, ProcClavier lpfn, IntPtr hMod, uint dwThreadId);
        [DllImport("user32.dll", SetLastError = true)]
        static extern bool UnhookWindowsHookEx(IntPtr hhk);
        [DllImport("user32.dll")]
        static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
        static extern IntPtr GetModuleHandle(string lpModuleName);
        [DllImport("user32.dll", SetLastError = true)]
        static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

        readonly Reglages reglages;
        readonly Action<Action> surFenetre; // exécute une action sur le fil de la fenêtre (hors du crochet)
        readonly ProcClavier proc; // gardé ici : sinon le ramasse-miettes le libère et Windows plante en l'appelant
        IntPtr crochet = IntPtr.Zero;
        string aApprendre; // action du prochain bouton appuyé, ou null
        readonly List<KeyValuePair<int, string>> appris = new List<KeyValuePair<int, string>>(); // code → action
        int vkTenu; // touche apprise en cours d'appui (pour avaler aussi son relâchement)
        public static readonly string[] ACTIONS = { "programme-suivant", "programme-precedent", "enreg" };

        // Appelé quand l'état change (bouton appris, erreur) : texte JSON pour la page.
        public Action<string> QuandChange;
        public string Erreur { get; private set; }
        // Action « enreg » : vrai si la page attend la touche et que Topo est devant (sinon le bouton reste normal).
        public Func<bool> PeutEnregistrer;
        // Action « enreg » : appelé sur le fil de la fenêtre.
        public Action QuandEnreg;

        public BoutonsTablette(Reglages reglages, Action<Action> surFenetre)
        {
            this.reglages = reglages;
            this.surFenetre = surFenetre;
            proc = Recevoir;
            foreach (var morceau in (reglages.Texte("boutons_tablette", "") ?? "").Split(';'))
            {
                var parties = morceau.Split('=');
                int vk;
                if (parties.Length == 2 && int.TryParse(parties[0], out vk) && vk > 0 && Array.IndexOf(ACTIONS, parties[1]) >= 0) Retenir(vk, parties[1]);
            }
            // Avant la 0.448.0 : bouton + et bouton −.
            int plus = reglages.Entier("bouton_plus_vk", 0), moins = reglages.Entier("bouton_moins_vk", 0);
            if (plus > 0 || moins > 0)
            {
                if (plus > 0) Retenir(plus, "programme-suivant");
                if (moins > 0) Retenir(moins, "programme-precedent");
                reglages.Ecrire("bouton_plus_vk", null);
                reglages.Ecrire("bouton_moins_vk", null);
                Garder();
            }
        }

        // Ajoute ou change l'action d'un code (un code n'a qu'une action).
        void Retenir(int vk, string action)
        {
            appris.RemoveAll(b => b.Key == vk);
            appris.Add(new KeyValuePair<int, string>(vk, action));
        }

        void Garder()
        {
            var textes = new List<string>();
            foreach (var b in appris) textes.Add(b.Key + "=" + b.Value);
            reglages.Ecrire("boutons_tablette", textes.Count > 0 ? string.Join(";", textes) : null);
        }

        string ActionDe(int vk)
        {
            foreach (var b in appris) if (b.Key == vk) return b.Value;
            return null;
        }

        // Pose le crochet (à appeler depuis le fil de la fenêtre, qui a une boucle de messages).
        public void Demarrer()
        {
            if (crochet != IntPtr.Zero) return;
            using (var processus = Process.GetCurrentProcess())
            using (var module = processus.MainModule)
                crochet = SetWindowsHookEx(WH_KEYBOARD_LL, proc, GetModuleHandle(module.ModuleName), 0);
            Erreur = crochet == IntPtr.Zero ? "écoute des boutons refusée par Windows (" + new Win32Exception(Marshal.GetLastWin32Error()).Message + ")" : null;
        }

        // Ordres de la page :
        //   "nouveau:<action>" : le prochain bouton appuyé fera cette action ; "annuler" : arrête d'apprendre ;
        //   "action:<code>:<action>" : change l'action d'un bouton ; "retirer:<code>" : l'oublie ; "oublier" : plus aucun bouton.
        public void Apprendre(string ordre)
        {
            var parties = (ordre ?? "").Split(':');
            int vk;
            switch (parties[0])
            {
                case "nouveau":
                    aApprendre = parties.Length > 1 && Array.IndexOf(ACTIONS, parties[1]) >= 0 ? parties[1] : "enreg";
                    break;
                case "action":
                    if (parties.Length > 2 && int.TryParse(parties[1], out vk) && Array.IndexOf(ACTIONS, parties[2]) >= 0 && ActionDe(vk) != null) { Retenir(vk, parties[2]); Garder(); }
                    break;
                case "retirer":
                    if (parties.Length > 1 && int.TryParse(parties[1], out vk)) { appris.RemoveAll(x => x.Key == vk); Garder(); }
                    aApprendre = null;
                    break;
                case "oublier":
                    appris.Clear();
                    Garder();
                    aApprendre = null;
                    break;
                default:
                    aApprendre = null;
                    break;
            }
            Signaler();
        }

        // État pour la page : { boutons: [{ code, action }], apprend (action en cours d'apprentissage ou ""), erreur }.
        public string EnJson()
        {
            var liste = new List<string>();
            foreach (var x in appris) liste.Add("{\"code\":" + x.Key + ",\"action\":" + Json.Ecrire(x.Value) + "}");
            return "{\"boutons\":[" + string.Join(",", liste) + "],\"apprend\":" + Json.Ecrire(aApprendre ?? "") + ",\"erreur\":" + Json.Ecrire(Erreur ?? "") + "}";
        }

        void Signaler() { var q = QuandChange; if (q != null) q(EnJson()); }

        IntPtr Recevoir(int nCode, IntPtr wParam, IntPtr lParam)
        {
            if (nCode >= 0)
            {
                int message = wParam.ToInt32();
                var touche = (KBDLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(KBDLLHOOKSTRUCT));
                bool appui = message == WM_KEYDOWN || message == WM_SYSKEYDOWN;
                bool relache = message == WM_KEYUP || message == WM_SYSKEYUP;
                // Nos propres Alt+Tab (touches « injectées ») passent tels quels.
                if ((touche.flags & LLKHF_INJECTED) == 0)
                {
                    if (appui && aApprendre != null)
                    {
                        Retenir(touche.vkCode, aApprendre);
                        Garder();
                        aApprendre = null;
                        vkTenu = touche.vkCode;
                        surFenetre(Signaler);
                        return (IntPtr)1; // avalée
                    }
                    string action = appui && touche.vkCode != 0 ? ActionDe(touche.vkCode) : null;
                    if (action == "enreg")
                    {
                        var peut = PeutEnregistrer;
                        if (peut != null && peut())
                        {
                            vkTenu = touche.vkCode;
                            var quand = QuandEnreg;
                            if (quand != null) surFenetre(quand);
                            return (IntPtr)1;
                        }
                    }
                    else if (action != null)
                    {
                        bool arriere = action == "programme-precedent";
                        vkTenu = touche.vkCode;
                        surFenetre(() => ChangerDeProgramme(arriere)); // jamais d'envoi de touches dans le crochet lui-même
                        return (IntPtr)1;
                    }
                    if (relache && touche.vkCode == vkTenu && vkTenu != 0) { vkTenu = 0; return (IntPtr)1; }
                }
            }
            return CallNextHookEx(crochet, nCode, wParam, lParam);
        }

        // Alt+Tab (ou Alt+Maj+Tab) appuyés et relâchés tout de suite : Windows passe au programme précédent.
        static void ChangerDeProgramme(bool arriere)
        {
            var touches = new System.Collections.Generic.List<INPUT>();
            Action<ushort, bool> ajouter = (vk, haut) => touches.Add(new INPUT { type = INPUT_KEYBOARD, u = new UNION_INPUT { ki = new KEYBDINPUT { wVk = vk, dwFlags = haut ? KEYEVENTF_KEYUP : 0 } } });
            ajouter(VK_MENU, false);
            if (arriere) ajouter(VK_SHIFT, false);
            ajouter(VK_TAB, false);
            ajouter(VK_TAB, true);
            if (arriere) ajouter(VK_SHIFT, true);
            ajouter(VK_MENU, true);
            SendInput((uint)touches.Count, touches.ToArray(), Marshal.SizeOf(typeof(INPUT)));
        }

        public void Dispose()
        {
            if (crochet != IntPtr.Zero) { UnhookWindowsHookEx(crochet); crochet = IntPtr.Zero; }
        }
    }
}
