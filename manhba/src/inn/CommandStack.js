/**
 * CommandStack
 * 30-step FIFO Undo/Redo stack with immutable command descriptors
 * and exact 1:1 costDelta reversal for 3D Renovation & Interior Design.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/CommandStack',
  phase: 'VS-M3',
  responsibility: '30-step FIFO undo/redo stack with exact costDelta reversal',
});

export const MAX_HISTORY = 30;

function freezeCostDelta(cost = null) {
  const src = cost || {};
  const mat = src.materials || {};
  return Object.freeze({
    coin: Number(src.coin || 0),
    materials: Object.freeze({
      agedTimber: Number(mat.agedTimber || 0),
      bluestone: Number(mat.bluestone || 0),
      celadonTile: Number(mat.celadonTile || 0),
      spiritSilk: Number(mat.spiritSilk || 0),
    }),
  });
}

function makeCommand(type, { execute, undo, costDelta = null, payload = null } = {}) {
  const frozenDelta = freezeCostDelta(costDelta);
  const frozenPayload = payload ? Object.freeze({ ...payload }) : Object.freeze({});
  return Object.freeze({
    type,
    costDelta: frozenDelta,
    payload: frozenPayload,
    execute() {
      if (typeof execute === 'function') {
        return execute(frozenPayload, frozenDelta);
      }
      return true;
    },
    undo() {
      if (typeof undo === 'function') {
        return undo(frozenPayload, frozenDelta);
      }
      return true;
    },
  });
}

export class PlaceItemCmd {
  constructor(options = {}) {
    const cmd = makeCommand('PlaceItemCmd', options);
    this.type = cmd.type;
    this.costDelta = cmd.costDelta;
    this.payload = cmd.payload;
    this.execute = cmd.execute;
    this.undo = cmd.undo;
    Object.freeze(this);
  }
}

export class MoveRotateItemCmd {
  constructor(options = {}) {
    const cmd = makeCommand('MoveRotateItemCmd', options);
    this.type = cmd.type;
    this.costDelta = cmd.costDelta;
    this.payload = cmd.payload;
    this.execute = cmd.execute;
    this.undo = cmd.undo;
    Object.freeze(this);
  }
}

export class RemoveItemCmd {
  constructor(options = {}) {
    const cmd = makeCommand('RemoveItemCmd', options);
    this.type = cmd.type;
    this.costDelta = cmd.costDelta;
    this.payload = cmd.payload;
    this.execute = cmd.execute;
    this.undo = cmd.undo;
    Object.freeze(this);
  }
}

export class ChangeMaterialVariantCmd {
  constructor(options = {}) {
    const cmd = makeCommand('ChangeMaterialVariantCmd', options);
    this.type = cmd.type;
    this.costDelta = cmd.costDelta;
    this.payload = cmd.payload;
    this.execute = cmd.execute;
    this.undo = cmd.undo;
    Object.freeze(this);
  }
}

export class PaintSurfaceCmd {
  constructor(options = {}) {
    const cmd = makeCommand('PaintSurfaceCmd', options);
    this.type = cmd.type;
    this.costDelta = cmd.costDelta;
    this.payload = cmd.payload;
    this.execute = cmd.execute;
    this.undo = cmd.undo;
    Object.freeze(this);
  }
}

export class CommandStack {
  constructor({ maxSteps = MAX_HISTORY } = {}) {
    this.maxSteps = Math.max(1, Number(maxSteps) || MAX_HISTORY);
    this._undoStack = [];
    this._redoStack = [];
  }

  pushAndExecute(cmd) {
    if (!cmd || typeof cmd.execute !== 'function' || typeof cmd.undo !== 'function') {
      return false;
    }
    const ok = cmd.execute();
    if (ok === false) return false;

    this._undoStack.push(cmd);
    if (this._undoStack.length > this.maxSteps) {
      this._undoStack.shift();
    }
    this._redoStack.length = 0;
    return true;
  }

  undo() {
    if (this._undoStack.length === 0) return null;
    const cmd = this._undoStack.pop();
    const ok = cmd.undo();
    if (ok === false) {
      this._undoStack.push(cmd);
      return null;
    }
    this._redoStack.push(cmd);
    return cmd;
  }

  redo() {
    if (this._redoStack.length === 0) return null;
    const cmd = this._redoStack.pop();
    const ok = cmd.execute();
    if (ok === false) {
      this._redoStack.push(cmd);
      return null;
    }
    this._undoStack.push(cmd);
    if (this._undoStack.length > this.maxSteps) {
      this._undoStack.shift();
    }
    return cmd;
  }

  canUndo() {
    return this._undoStack.length > 0;
  }

  canRedo() {
    return this._redoStack.length > 0;
  }

  clear() {
    this._undoStack.length = 0;
    this._redoStack.length = 0;
  }

  getHistoryState() {
    return {
      undoCount: this._undoStack.length,
      redoCount: this._redoStack.length,
      maxSteps: this.maxSteps,
    };
  }
}
