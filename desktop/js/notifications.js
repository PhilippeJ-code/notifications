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
  if (!container || !container.isConnected) return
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

function openTestNotificationModal(cmdId) {
  let testTitle = '{{Test}}'
  let testMessage = '{{Ceci est un test de notification}}'

  let content = '<div class="form-horizontal">'
  content += '<div class="form-group">'
  content += '<label class="col-sm-3 control-label">{{Titre}}</label>'
  content += '<div class="col-sm-9">'
  content += '<input type="text" class="form-control" id="in_testNotifTitle" value="' + testTitle + '" />'
  content += '</div>'
  content += '</div>'
  content += '<div class="form-group">'
  content += '<label class="col-sm-3 control-label">{{Message}}</label>'
  content += '<div class="col-sm-9">'
  content += '<textarea class="form-control" id="in_testNotifMessage" rows="3">' + testMessage + '</textarea>'
  content += '</div>'
  content += '</div>'
  content += '</div>'

  function onDialogInput(e) {
    if (!e.target) return
    if (e.target.id === 'in_testNotifTitle') {
      testTitle = e.target.value
    } else if (e.target.id === 'in_testNotifMessage') {
      testMessage = e.target.value
    }
  }
  document.addEventListener('input', onDialogInput)

  const handleConfirm = function(result) {
    const titleEl = document.getElementById('in_testNotifTitle')
    const messageEl = document.getElementById('in_testNotifMessage')
    if (titleEl) testTitle = titleEl.value
    if (messageEl) testMessage = messageEl.value
    document.removeEventListener('input', onDialogInput)

    if (!result) return

    jeedom.cmd.execute({
      id: cmdId,
      value: {
        title: testTitle,
        message: testMessage
      },
      error: function(error) {
        jeedomUtils.showAlert({ message: error.message, level: 'danger' })
      },
      success: function() {
        jeedomUtils.showAlert({ message: '{{Notification de test envoyée.}}', level: 'success' })
      }
    })
  }

  if (typeof jeeDialog !== 'undefined' && typeof jeeDialog.confirm === 'function') {
    jeeDialog.confirm({
      title: '{{Tester la notification}}',
      message: content
    }, handleConfirm)
  } else if (typeof bootbox !== 'undefined' && typeof bootbox.confirm === 'function') {
    bootbox.confirm({
      title: '{{Tester la notification}}',
      message: content,
      callback: handleConfirm
    })
  } else {
    document.removeEventListener('input', onDialogInput)
    handleConfirm(true)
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

      const testBtn = event.target.closest('#bt_testNotifications')
      if (testBtn) {
        const notifyRow = document.querySelector('#table_cmd tr.cmd[data-logical-id="notify"]')
        const cmdId = testBtn.dataset.cmdId || (notifyRow ? notifyRow.getAttribute('data-cmd_id') : '')
        if (!is_numeric(cmdId)) {
          jeedomUtils.showAlert({ message: '{{Veuillez sauvegarder cet équipement avant de tester.}}', level: 'warning' })
          return
        }
        if (typeof jeeFrontEnd !== 'undefined' && jeeFrontEnd.modifyWithoutSave) {
          jeedomUtils.showAlert({ message: '{{Des modifications ne sont pas sauvegardées : le test utilise la dernière configuration enregistrée.}}', level: 'warning' })
        }
        openTestNotificationModal(cmdId)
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

    eqLogicTab.addEventListener('change', function(event) {
      const exprField = event.target.closest('.expressionAttr')
      if (!exprField) return
      markModified()

      if (exprField.getAttribute('data-l1key') === 'cmd') {
        const type = exprField.getAttribute('data-type')
        const row = type ? exprField.closest('.' + type) : null
        const actionOptionsEl = row ? row.querySelector('.actionOptions') : null
        if (!actionOptionsEl) return

        const cmdValue = exprField.value.trim()
        if (cmdValue === '') {
          setActionOptionsHtml(actionOptionsEl, '')
        } else {
          jeedom.cmd.displayActionOption(cmdValue, '', function(html) {
            setActionOptionsHtml(actionOptionsEl, html)
          })
        }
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
  newRow.setAttribute('data-logical-id', init(_cmd.logicalId))
  tableCmd.querySelector('tbody').appendChild(newRow)

  newRow.setJeeValues(_cmd, '.cmdAttr')
  jeedom.cmd.changeType(newRow, init(_cmd.subType))

  if (_cmd.logicalId === 'notify') {
    newRow.querySelectorAll('.cmdAttr[data-l1key="type"], .cmdAttr[data-l1key="subType"]').forEach(el => {
      el.disabled = true
    })
    const testBtn = document.getElementById('bt_testNotifications')
    if (testBtn && is_numeric(_cmd.id)) {
      testBtn.dataset.cmdId = _cmd.id
      testBtn.style.display = ''
    }
  }
}

// Ajout d'une action de notification
function addAction(_action, _type) {
  const container = document.getElementById('div_' + _type)
  if (!container) return

  const actionData = (isset(_action) && typeof _action === 'object' && !Array.isArray(_action))
    ? Object.assign({}, _action)
    : {}
  const rawOptions = actionData.options
  actionData.options = (isset(rawOptions) && typeof rawOptions === 'object' && !Array.isArray(rawOptions))
    ? Object.assign({}, rawOptions)
    : {}
  if (!isset(actionData.options.enable)) {
    actionData.options.enable = 1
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
  div += '<input class="expressionAttr form-control" data-l1key="cmd" data-type="' + _type + '" />'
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
  newRow.setJeeValues(actionData, '.expressionAttr')

  const cmdValue = init(actionData.cmd, '')
  if (cmdValue !== '') {
    const actionOptionsEl = newRow.querySelector('.actionOptions')
    jeedom.cmd.displayActionOption(cmdValue, actionData.options, function(html) {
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

  const testBtn = document.getElementById('bt_testNotifications')
  if (testBtn) {
    const notifyCmd = Array.isArray(_eqLogic.cmd)
      ? _eqLogic.cmd.find(cmd => cmd && cmd.logicalId === 'notify' && is_numeric(cmd.id))
      : null
    if (notifyCmd) {
      testBtn.dataset.cmdId = notifyCmd.id
      testBtn.style.display = ''
    } else {
      const notifyRow = document.querySelector('#table_cmd tr.cmd[data-logical-id="notify"]')
      const rowCmdId = notifyRow ? notifyRow.getAttribute('data-cmd_id') : ''
      if (is_numeric(rowCmdId)) {
        testBtn.dataset.cmdId = rowCmdId
        testBtn.style.display = ''
      } else {
        delete testBtn.dataset.cmdId
        testBtn.style.display = 'none'
      }
    }
  }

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
