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

"use strict"

function markModified() {
  if (typeof jeeFrontEnd !== 'undefined') {
    jeeFrontEnd.modifyWithoutSave = true
  }
}

function setActionOptionsHtml(container, html) {
  if (!container) return
  container.innerHTML = html || ''
  container.querySelectorAll('script').forEach(script => {
    const newScript = document.createElement('script')
    if (script.src) {
      newScript.src = script.src
    } else {
      newScript.textContent = script.textContent
    }
    script.replaceWith(newScript)
  })
  if (typeof jeedomUtils !== 'undefined' && typeof jeedomUtils.initTooltips === 'function') {
    jeedomUtils.initTooltips(container)
  }
}

// Initialisation dans une IIFE pour éviter toute redéclaration lors des rechargements AJAX Jeedom
;(function() {
  const eqLogicTab = document.getElementById('eqlogictab')
  if (eqLogicTab) {
    eqLogicTab.addEventListener('click', function(event) {
      const addBtn = event.target.closest('.addAction')
      if (addBtn) {
        addAction({}, addBtn.getAttribute('data-type'))
        markModified()
        return
      }

      const removeBtn = event.target.closest('.bt_removeAction')
      if (removeBtn) {
        const type = removeBtn.getAttribute('data-type')
        const row = type ? removeBtn.closest('.' + type) : null
        if (row) {
          row.remove()
          markModified()
        }
        return
      }

      const selectBtn = event.target.closest('.listCmdAction')
      if (selectBtn) {
        const type = selectBtn.getAttribute('data-type')
        const row = type ? selectBtn.closest('.' + type) : null
        if (!row) return
        const cmdInput = row.querySelector('.expressionAttr[data-l1key="cmd"]')
        const actionOptionsEl = row.querySelector('.actionOptions')

        jeedom.cmd.getSelectModal({ cmd: { type: 'action' } }, function(result) {
          cmdInput.value = result.human
          jeedom.cmd.displayActionOption(cmdInput.value, '', function(html) {
            setActionOptionsHtml(actionOptionsEl, html)
            markModified()
          })
        })
      }
    })
  }

  // Réordonnancement par glisser-déposer des actions de notification
  const divActNotification = document.getElementById('div_act_notification')
  if (divActNotification && typeof Sortable !== 'undefined') {
    Sortable.create(divActNotification, {
      direction: 'vertical',
      draggable: '.act_notification',
      handle: '.bt_sortable',
      onUpdate: function() {
        markModified()
      }
    })
  }
})()

// Ajout d'une ligne de commande dans le tableau des commandes
function addCmdToTable(_cmd) {
  const tableCmd = document.getElementById('table_cmd')
  if (tableCmd == null) return

  if (tableCmd.querySelector('thead') == null) {
    let table = '<thead>'
    table += '<tr>'
    table += '<th>{{Id}}</th>'
    table += '<th>{{Nom}}</th>'
    table += '<th>{{Type}}</th>'
    table += '<th>{{Paramètres}}</th>'
    table += '<th>{{Etat}}</th>'
    table += '<th>{{Action}}</th>'
    table += '</tr>'
    table += '</thead>'
    table += '<tbody></tbody>'
    tableCmd.insertAdjacentHTML('beforeend', table)
  }

  if (!isset(_cmd)) {
    _cmd = { configuration: {} }
  }
  if (!isset(_cmd.configuration)) {
    _cmd.configuration = {}
  }

  let tr = ''
  tr += '<td style="min-width:50px;width:70px;">'
  tr += '<span class="cmdAttr" data-l1key="id"></span>'
  tr += '</td>'
  tr += '<td>'
  tr += '<div class="row">'
  tr += '<div class="col-sm-6">'
  tr += '<a class="cmdAction btn btn-default btn-sm" data-l1key="chooseIcon"><i class="fas fa-flag"></i> {{Icône}}</a>'
  tr += '<span class="cmdAttr" data-l1key="display" data-l2key="icon" style="margin-left : 10px;"></span>'
  tr += '</div>'
  tr += '<div class="col-sm-6">'
  tr += '<input class="cmdAttr form-control input-sm" data-l1key="name">'
  tr += '</div>'
  tr += '</div>'
  tr += '<select class="cmdAttr form-control input-sm" data-l1key="value" style="display : none;margin-top : 5px;" title="{{La valeur de la commande vaut par défaut la commande}}">'
  tr += '<option value="">{{Aucune}}</option>'
  tr += '</select>'
  tr += '</td>'
  tr += '<td>'
  tr += '<span class="type" type="' + init(_cmd.type) + '">' + jeedom.cmd.availableType() + '</span>'
  tr += '<span class="subType" subType="' + init(_cmd.subType) + '"></span>'
  tr += '</td>'
  tr += '<td>'
  tr += '<input class="tooltips cmdAttr form-control input-sm" data-l1key="configuration" data-l2key="minValue" placeholder="{{Min}}" title="{{Min}}" style="width:30%;display:inline-block;">'
  tr += '<input class="tooltips cmdAttr form-control input-sm" data-l1key="configuration" data-l2key="maxValue" placeholder="{{Max}}" title="{{Max}}" style="width:30%;display:inline-block;">'
  tr += '<input class="cmdAttr form-control input-sm" data-l1key="unite" placeholder="{{Unité}}" title="{{Unité}}" style="width:30%;display:inline-block;margin-left:2px;">'
  tr += '<input class="tooltips cmdAttr form-control input-sm" data-l1key="configuration" data-l2key="listValue" placeholder="{{Liste de valeur|texte séparé par ;}}" title="{{Liste}}">'
  tr += '<span><label class="checkbox-inline"><input type="checkbox" class="cmdAttr checkbox-inline" data-l1key="isVisible" checked/>{{Afficher}}</label></span> '
  tr += '<span><label class="checkbox-inline"><input type="checkbox" class="cmdAttr checkbox-inline" data-l1key="isHistorized"/>{{Historiser}}</label></span> '
  tr += '<span><label class="checkbox-inline"><input type="checkbox" class="cmdAttr" data-l1key="display" data-l2key="invertBinary"/>{{Inverser}}</label></span> '
  tr += '</td>'
  tr += '<td>'
  tr += '<span class="cmdAttr" data-l1key="htmlstate"></span>'
  tr += '</td>'
  tr += '<td>'
  if (is_numeric(_cmd.id)) {
    tr += '<a class="btn btn-default btn-xs cmdAction" data-action="configure"><i class="fas fa-cogs"></i></a> '
    tr += '<a class="btn btn-default btn-xs cmdAction" data-action="test"><i class="fas fa-rss"></i> {{Tester}}</a>'
  }
  if (_cmd.logicalId !== 'notify') {
    tr += '<i class="fas fa-minus-circle pull-right cmdAction cursor" data-action="remove"></i>'
  }
  tr += '</td>'

  const newRow = document.createElement('tr')
  newRow.innerHTML = tr
  newRow.classList.add('cmd')
  newRow.setAttribute('data-cmd_id', init(_cmd.id))
  tableCmd.querySelector('tbody').appendChild(newRow)

  const eqLogicIdEl = document.querySelector('.eqLogicAttr[data-l1key="id"]')
  const eqLogicId = eqLogicIdEl ? eqLogicIdEl.jeeValue() : ''

  jeedom.eqLogic.buildSelectCmd({
    id: eqLogicId,
    filter: { type: 'info' },
    error: function(error) {
      jeedomUtils.showAlert({ message: error.message, level: 'danger' })
    },
    success: function(result) {
      newRow.querySelector('.cmdAttr[data-l1key="value"]').insertAdjacentHTML('beforeend', result)
      newRow.setJeeValues(_cmd, '.cmdAttr')
      jeedom.cmd.changeType(newRow, init(_cmd.subType))
    }
  })
}

// Ajout d'une action de notification
function addAction(_action, _type) {
  const container = document.getElementById('div_' + _type)
  if (!container) return

  if (!isset(_action)) {
    _action = {}
  }
  if (!isset(_action.options)) {
    _action.options = {}
  }
  if (!isset(_action.options.enable)) {
    _action.options.enable = 1
  }

  let div = '<div class="' + _type + '">'
  div += '<div class="form-group">'
  div += '<label class="col-sm-1 control-label">'
  div += '<i class="fas fa-arrows-alt-v bt_sortable cursor" title="{{Déplacer}}"></i> '
  div += '<input type="checkbox" class="expressionAttr" data-l1key="options" data-l2key="enable" checked title="{{Décocher pour désactiver cette action}}" />'
  div += '</label>'
  div += '<div class="col-sm-4">'
  div += '<div class="input-group">'
  div += '<span class="input-group-btn">'
  div += '<a class="btn btn-default bt_removeAction roundedLeft" data-type="' + _type + '" title="{{Supprimer}}"><i class="fas fa-minus-circle"></i></a>'
  div += '</span>'
  div += '<input class="expressionAttr form-control cmdAction" data-l1key="cmd" data-type="' + _type + '" />'
  div += '<span class="input-group-btn">'
  div += '<a class="btn btn-default listCmdAction roundedRight" data-type="' + _type + '" title="{{Sélectionner une commande}}"><i class="fas fa-list-alt"></i></a>'
  div += '</span>'
  div += '</div>'
  div += '</div>'
  div += '<div class="col-sm-7 actionOptions"></div>'
  div += '</div>'
  div += '</div>'

  container.insertAdjacentHTML('beforeend', div)
  const newRow = container.lastElementChild
  newRow.setJeeValues(_action, '.expressionAttr')

  const cmdValue = init(_action.cmd, '')
  if (cmdValue !== '') {
    const actionOptionsEl = newRow.querySelector('.actionOptions')
    jeedom.cmd.displayActionOption(cmdValue, _action.options, function(html) {
      setActionOptionsHtml(actionOptionsEl, html)
    })
  }
}

function saveEqLogic(_eqLogic) {
  if (!isset(_eqLogic.configuration)) {
    _eqLogic.configuration = {}
  }

  const actions = document.querySelectorAll('#div_act_notification .act_notification').getJeeValues('.expressionAttr')
  _eqLogic.configuration.actions = Array.isArray(actions)
    ? actions.filter(action => action && typeof action.cmd === 'string' && action.cmd.trim() !== '')
    : []

  if (isset(_eqLogic.configuration.consigne_conf)) {
    delete _eqLogic.configuration.consigne_conf
  }

  return _eqLogic
}

function printEqLogic(_eqLogic) {
  const container = document.getElementById('div_act_notification')
  if (!container) return
  container.innerHTML = ''

  if (isset(_eqLogic.configuration)) {
    const actions = isset(_eqLogic.configuration.actions)
      ? _eqLogic.configuration.actions
      : _eqLogic.configuration.consigne_conf
    if (Array.isArray(actions)) {
      actions.forEach(action => {
        addAction(action, 'act_notification')
      })
    }
  }
}
