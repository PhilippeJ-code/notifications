<?php

/* This file is part of Jeedom.
 *
 * Jeedom is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Jeedom is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Jeedom. If not, see <http://www.gnu.org/licenses/>.
 */

require_once __DIR__ . '/../../../../core/php/core.inc.php';

class notifications extends eqLogic
{
    /** @var array<string, bool> Garde contre les boucles de notifications (directes ou croisées) */
    private static $runningEqLogics = array();

    public function preSave()
    {
        if (is_array($this->getConfiguration('actions', null)) && $this->getConfiguration('consigne_conf', null) !== null) {
            $this->setConfiguration('consigne_conf', null);
        }
    }

    public function postSave()
    {
        $obj = $this->getCmd(null, 'notify');
        $needsSave = false;
        if (!is_object($obj)) {
            $obj = new notificationsCmd();
            $obj->setName(__('Notification', __FILE__));
            $obj->setEqLogic_id($this->getId());
            $obj->setLogicalId('notify');
            $obj->setIsVisible(1);
            $needsSave = true;
        }
        if ($obj->getType() !== 'action') {
            $obj->setType('action');
            $needsSave = true;
        }
        if ($obj->getSubType() !== 'message') {
            $obj->setSubType('message');
            $needsSave = true;
        }
        if ($needsSave) {
            $obj->save();
        }
    }

    /**
     * Retourne la liste des actions configurées (avec repli sur l'ancienne clé consigne_conf).
     *
     * @return array
     */
    public function getNotificationActions()
    {
        $actions = $this->getConfiguration('actions', null);
        if (!is_array($actions)) {
            $legacy = $this->getConfiguration('consigne_conf', array());
            $actions = is_array($legacy) ? $legacy : array();
        }
        return $actions;
    }

    /**
     * Envoie la notification vers toutes les actions configurées sur l'équipement.
     *
     * @param string $titre
     * @param string $message
     * @param array  $extraOptions Options additionnelles reçues (ex: files, answer, timeout, variable...)
     */
    public function envoyerNotifications($titre, $message, $extraOptions = array())
    {
        if (!$this->getIsEnable()) {
            log::add(__CLASS__, 'debug', $this->getHumanName() . ' : ' . __('Équipement désactivé, notifications ignorées.', __FILE__));
            return;
        }

        $eqLogicId = (string) $this->getId();
        if (isset(self::$runningEqLogics[$eqLogicId])) {
            log::add(__CLASS__, 'warning', $this->getHumanName() . ' : ' . __('Boucle de notification détectée, exécution interrompue.', __FILE__));
            return;
        }

        $actions = $this->getNotificationActions();
        if (empty($actions)) {
            log::add(__CLASS__, 'debug', $this->getHumanName() . ' : ' . __('Aucune action configurée.', __FILE__));
            return;
        }

        self::$runningEqLogics[$eqLogicId] = true;
        try {
            foreach ($actions as $action) {
                if (!is_array($action) || empty($action['cmd'])) {
                    continue;
                }

                if (isset($action['options']['enable']) && $action['options']['enable'] == 0) {
                    log::add(__CLASS__, 'debug', $this->getHumanName() . ' : ' . __('Action désactivée, ignorée : ', __FILE__) . $action['cmd']);
                    continue;
                }

                try {
                    $cmdId = str_replace('#', '', (string) $action['cmd']);
                    $cmd = is_numeric($cmdId) ? cmd::byId($cmdId) : cmd::byString($action['cmd']);
                    if (!is_object($cmd)) {
                        log::add(__CLASS__, 'warning', $this->getHumanName() . ' : ' . __('Commande introuvable : ', __FILE__) . $action['cmd']);
                        continue;
                    }

                    if ($cmd->getEqLogic_id() == $this->getId()) {
                        log::add(__CLASS__, 'warning', $this->getHumanName() . ' : ' . __('Auto-appel détecté et ignoré pour la commande : ', __FILE__) . $action['cmd']);
                        continue;
                    }

                    $options = (isset($action['options']) && is_array($action['options'])) ? $action['options'] : array();
                    unset($options['enable']);

                    $isMessageCmd = ($cmd->getType() === 'action' && $cmd->getSubType() === 'message');

                    if ($isMessageCmd && is_array($extraOptions)) {
                        $forwardableKeys = array('files', 'answer', 'timeout', 'variable', 'emptyBefore');
                        foreach ($forwardableKeys as $key) {
                            if (isset($extraOptions[$key]) && (!isset($options[$key]) || $options[$key] === '')) {
                                $options[$key] = $extraOptions[$key];
                            }
                        }
                    }

                    $replacements = array(
                        '#title#' => $titre,
                        '#message#' => $message,
                    );

                    if (isset($options['title']) || $isMessageCmd) {
                        $tplTitle = isset($options['title']) ? trim((string) $options['title']) : '';
                        $options['title'] = ($tplTitle === '') ? $titre : strtr($tplTitle, $replacements);
                    }

                    if (isset($options['message']) || $isMessageCmd) {
                        $tplMessage = isset($options['message']) ? trim((string) $options['message']) : '';
                        $options['message'] = ($tplMessage === '') ? $message : strtr($tplMessage, $replacements);
                    }

                    log::add(__CLASS__, 'debug', $this->getHumanName() . ' : ' . __('Exécution de ', __FILE__) . $cmd->getHumanName() . ' ' . json_encode($options, JSON_UNESCAPED_UNICODE));
                    scenarioExpression::createAndExec('action', $action['cmd'], $options);
                } catch (Throwable $e) {
                    log::add(__CLASS__, 'error', $this->getHumanName() . __(' : Erreur lors de l\'exécution de ', __FILE__) . $action['cmd'] . __('. Détails : ', __FILE__) . $e->getMessage());
                }
            }
        } finally {
            unset(self::$runningEqLogics[$eqLogicId]);
        }
    }
}

class notificationsCmd extends cmd
{
    public function dontRemoveCmd()
    {
        return $this->getLogicalId() === 'notify';
    }

    public function execute($_options = array())
    {
        $eqLogic = $this->getEqLogic();
        if (!is_object($eqLogic)) {
            return;
        }

        if ($this->getType() === 'action' && $this->getSubType() === 'message') {
            if (!is_array($_options)) {
                $_options = array();
            }
            $titre = isset($_options['title']) ? (string) $_options['title'] : '';
            $message = isset($_options['message']) ? (string) $_options['message'] : '';
            $eqLogic->envoyerNotifications($titre, $message, $_options);
        }
    }
}
