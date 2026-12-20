# Changelog plugin Notifications

>**IMPORTANT**
>
>Pour rappel s'il n'y a pas d'information sur la mise à jour, c'est que celle-ci concerne uniquement de la mise à jour de documentation, de traduction ou de texte.

## Améliorations et corrections

- Compatibilité Jeedom 4.4+ et PHP 8+ (correction d'une erreur si aucune action n'est configurée).
- Correction du canal de log (`notifications` au lieu de `vueThermostat`).
- Protection contre les boucles de notification (auto-appel et boucles croisées) et respect de l'état actif de l'équipement.
- Support des tags `#title#` et `#message#` dans les champs titre et message des actions cibles, et relais des pièces jointes (`files`) et options complémentaires.
- Ajout de l'activation/désactivation individuelle et du réordonnancement (glisser-déposer) des actions de notification.
- Migration automatique de la configuration (`consigne_conf` vers `actions`) et nettoyage des fichiers inutilisés du template.
