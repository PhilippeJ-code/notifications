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

require_once dirname(__FILE__) . '/../../../core/php/core.inc.php';

// Fonction exécutée automatiquement après l'installation du plugin
function notifications_install()
{
}

// Fonction exécutée automatiquement après la mise à jour du plugin
function notifications_update()
{
    foreach (eqLogic::byType('notifications') as $eqLogic) {
        $legacy = $eqLogic->getConfiguration('consigne_conf', null);
        $current = $eqLogic->getConfiguration('actions', null);
        if (is_array($legacy) && !is_array($current)) {
            $eqLogic->setConfiguration('actions', $legacy);
            $eqLogic->setConfiguration('consigne_conf', null);
            $eqLogic->save();
        }
    }
}

// Fonction exécutée automatiquement après la suppression du plugin
function notifications_remove()
{
}
