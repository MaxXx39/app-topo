using System;
using System.Collections.Generic;
using System.IO;
using Microsoft.Win32;

namespace Topo
{
    // Envoi par mail sur les tablettes Windows (0.432.0, demande n° 86, choix du 05.12 : Thunderbird) : Thunderbird, s'il est
    // installé, s'ouvre sur un nouveau mail avec le fichier déjà joint (adresse et objet remplis) ; il ne reste qu'à
    // toucher « Envoyer ». Sans Thunderbird : comme avant (fichier dans Documents › Topo › Envois + mail vide).
    static class Thunderbird
    {
        /** Chemin de thunderbird.exe (registre « App Paths », puis les dossiers d'installation habituels), ou null. */
        public static string Trouver()
        {
            foreach (RegistryKey racine in new[] { Registry.CurrentUser, Registry.LocalMachine })
            {
                try
                {
                    using (RegistryKey cle = racine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\thunderbird.exe"))
                    {
                        string chemin = cle?.GetValue(null) as string;
                        if (!string.IsNullOrEmpty(chemin) && File.Exists(chemin.Trim('"'))) return chemin.Trim('"');
                    }
                }
                catch (Exception) { /* registre illisible : on cherche dans les dossiers */ }
            }
            var dossiers = new List<string>();
            foreach (var d in new[] { Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.LocalApplicationData })
            {
                string base_ = Environment.GetFolderPath(d);
                if (!string.IsNullOrEmpty(base_)) dossiers.Add(Path.Combine(base_, "Mozilla Thunderbird", "thunderbird.exe"));
            }
            foreach (string c in dossiers) if (File.Exists(c)) return c;
            return null;
        }

        /**
         * Valeur d'un champ de « -compose » : entre apostrophes, donc sans apostrophe ni guillemet (remplacés par ’ et ”) ;
         * les virgules sont permises entre apostrophes.
         */
        static string Propre(string v)
        {
            return (v ?? "").Replace("'", "’").Replace("\"", "”").Trim();
        }

        /** Message du mail en HTML simple (0.433.0) : &, <, > échappés, retours à la ligne en <br>. */
        static string CorpsHtml(string message)
        {
            string t = Propre(message).Replace("&", "&amp;").Replace("<", "&lt;").Replace(">", "&gt;");
            return t.Replace("\r\n", "\n").Replace("\n", "<br>");
        }

        /**
         * Arguments de thunderbird.exe pour un nouveau mail : -compose "to='…',subject='…',body='…',format=1,attachment='file:///…'".
         * adresse peut être vide (le destinataire est choisi dans Thunderbird) ; message vide = pas de texte (0.433.0 : objet et
         * message préparés par Topo : affaire, projet, utilisateur, appareil).
         */
        public static string ArgumentsCompose(string adresse, string objet, string fichier, string message = null)
        {
            var champs = new List<string>();
            if (!string.IsNullOrWhiteSpace(adresse)) champs.Add("to='" + Propre(adresse) + "'");
            champs.Add("subject='" + Propre(objet) + "'");
            if (!string.IsNullOrWhiteSpace(message))
            {
                champs.Add("body='" + CorpsHtml(message) + "'");
                champs.Add("format=1");
            }
            champs.Add("attachment='" + new Uri(fichier).AbsoluteUri.Replace("'", "%27") + "'");
            return "-compose \"" + string.Join(",", champs) + "\"";
        }
    }
}
