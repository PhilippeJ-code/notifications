# Plugin Notifications pour Jeedom

Ce plugin permet, sur la base d'une commande de notification unique, d'en relayer plusieurs simultanément.

## 1. Configuration du plugin

Rien de particulier dans la configuration globale de ce plugin (compatible Jeedom 4.4+).

## 2. Configuration d'un équipement

Chaque équipement crée automatiquement une commande action/message **Notification**.

Dans la section **Actions de notification**, ajoutez les commandes à exécuter lors de la réception d'une notification :

- **Activation individuelle** : la case à cocher en début de ligne permet d'activer ou de désactiver temporairement une cible sans la supprimer.
- **Ordre d'exécution** : utilisez l'icône de déplacement pour réordonner les actions par glisser-déposer.
- **Tags disponibles** : dans les champs *Titre* et *Message* de chaque action cible, vous pouvez utiliser `#title#` et `#message#` (laissez un champ vide pour transmettre directement la valeur d'origine).
- **Pièces jointes et options** : les options additionnelles reçues (par exemple `files` pour les captures caméra) sont automatiquement relayées aux commandes cibles.
