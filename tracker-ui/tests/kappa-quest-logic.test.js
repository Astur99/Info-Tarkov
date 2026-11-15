import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuestGraph,
  getAvailableTaskIds,
  getCompletionTaskRequirementIds,
  getFittedTreeTransform,
  getKappaTaskIds,
  MAX_QUESTS_PER_ROW
} from '../src/modules/kappa/kappaUtils.js';
import { getQuestTraders } from '../src/modules/kappa/kappaData.js';
import { normalizeTarkovHelpTasks } from '../src/modules/kappa/tarkovHelpNormalizer.js';

const requirement = (task, status) => ({ task: { id: task }, status });
const makeTask = (id, taskRequirements = []) => ({
  id,
  name: id,
  trader: { name: 'Jaeger' },
  taskRequirements
});

test('initial quest tree fit centers the real graph bounds inside the usable viewport', () => {
  const nodes = [
    { id: 'left', x: -700, y: 100 },
    { id: 'right', x: 520, y: 850 }
  ];
  const fit = getFittedTreeTransform({
    nodes,
    viewportWidth: 1600,
    viewportHeight: 900,
    reservedRight: 300,
    padding: 40
  });
  const graphCenterX = (-700 + 520 + 340) / 2;
  const graphCenterY = (100 + 850 + 176) / 2;

  assert.ok(fit.zoom < 0.85);
  assert.ok(Math.abs(fit.pan.x + graphCenterX * fit.zoom - 650) < 0.001);
  assert.ok(Math.abs(fit.pan.y + graphCenterY * fit.zoom - 450) < 0.001);
});

test('compact quest graphs stay centered without unnecessary zooming out', () => {
  const fit = getFittedTreeTransform({
    nodes: [{ id: 'single', x: -170, y: 0 }],
    viewportWidth: 1600,
    viewportHeight: 900,
    reservedRight: 300,
    padding: 40
  });

  assert.equal(fit.zoom, 0.85);
  assert.ok(Math.abs(fit.pan.x + 0 * fit.zoom - 650) < 0.001);
  assert.ok(Math.abs(fit.pan.y + 88 * fit.zoom - 450) < 0.001);
});

test('tall quest trees open at the first row while staying horizontally centered', () => {
  const fit = getFittedTreeTransform({
    nodes: [
      { id: 'first', x: -1170, y: 0 },
      { id: 'last', x: 6030, y: 5092 }
    ],
    viewportWidth: 2556,
    viewportHeight: 1012,
    reservedRight: 330
  });
  const graphCenterX = (-1170 + 6370) / 2;

  assert.ok(Math.abs(fit.pan.x + graphCenterX * fit.zoom - 1113) < 0.001);
  assert.equal(fit.pan.y, 32);
  assert.ok(fit.zoom > 0.25);
});

test('quests linked by an active requirement unlock simultaneously', () => {
  const tasks = [
    makeTask('previous'),
    makeTask('trophy', [requirement('previous', ['complete'])]),
    makeTask('justice', [requirement('trophy', ['complete', 'active'])])
  ];

  const available = getAvailableTaskIds(tasks, ['previous']);
  assert.equal(available.has('trophy'), true);
  assert.equal(available.has('justice'), true);
  assert.deepEqual(getCompletionTaskRequirementIds(tasks[2]), []);

  const graph = buildQuestGraph({
    tasks,
    currentTrader: 'Jaeger',
    soloKappa: false,
    soloPendientes: false,
    completadas: ['previous']
  });
  const trophy = graph.nodos.find((node) => node.id === 'trophy');
  const justice = graph.nodos.find((node) => node.id === 'justice');
  assert.equal(trophy.y, justice.y);
  assert.equal(graph.conexiones.some((edge) => edge.id === 'trophy-justice'), false);
});

test('optimizer eligibility excludes quests until every completion requirement is met', () => {
  const tasks = [
    makeTask('trophy'),
    makeTask('controller'),
    makeTask('sellout'),
    makeTask('stray-dogs', [
      requirement('trophy', ['complete']),
      requirement('controller', ['complete']),
      requirement('sellout', ['complete'])
    ])
  ];

  assert.equal(
    getAvailableTaskIds(tasks, ['trophy', 'controller']).has('stray-dogs'),
    false
  );
  assert.equal(
    getAvailableTaskIds(tasks, ['trophy', 'controller', 'sellout']).has('stray-dogs'),
    true
  );
});

test('Kappa filtering includes completion prerequisites but skips active-only links', () => {
  const tasks = [
    makeTask('root'),
    makeTask('middle', [requirement('root', ['complete'])]),
    { ...makeTask('kappa-finish', [requirement('middle', ['complete'])]), kappaRequired: true },
    makeTask('active-only', [requirement('kappa-finish', ['complete', 'active'])])
  ];

  assert.deepEqual([...getKappaTaskIds(tasks)].sort(), ['kappa-finish', 'middle', 'root']);
});

test('quest graph packs independent quests without splitting a connected branch', () => {
  const roots = Array.from({ length: MAX_QUESTS_PER_ROW + 3 }, (_, index) =>
    makeTask(`root-${index}`)
  );
  const child = makeTask('child', [requirement('root-0', ['complete'])]);
  const graph = buildQuestGraph({
    tasks: [...roots, child],
    currentTrader: 'Jaeger',
    soloKappa: false,
    soloPendientes: false,
    completadas: []
  });

  const rootRows = new Set(roots.slice(1).map((task) =>
    graph.nodos.find((node) => node.id === task.id).y
  ));
  const connectedRoot = graph.nodos.find((node) => node.id === 'root-0');
  const childNode = graph.nodos.find((node) => node.id === 'child');
  assert.ok(rootRows.size >= 1);
  assert.ok(childNode.y > connectedRoot.y);
  assert.equal(childNode.x, connectedRoot.x);
  assert.equal(graph.conexiones.some((edge) => edge.id === 'root-0-child'), true);
});

test('cross-trader prerequisites influence depth without drawing a misleading local edge', () => {
  const externalParent = {
    ...makeTask('external-parent'),
    trader: { name: 'Prapor' }
  };
  const localChild = makeTask('local-child', [requirement('external-parent', ['complete'])]);
  const graph = buildQuestGraph({
    tasks: [externalParent, localChild],
    currentTrader: 'Jaeger',
    soloKappa: false,
    soloPendientes: false,
    completadas: []
  });

  assert.ok(graph.nodos.find((node) => node.id === 'local-child').y > 0);
  assert.equal(graph.conexiones.length, 0);
});

test('quest giver tabs retain the canonical order and include live additions', () => {
  const traders = getQuestTraders([
    { trader: { name: 'BTR Driver' } },
    { trader: { name: 'Prapor' } },
    { trader: { name: 'Ref' } }
  ]);

  assert.deepEqual(traders, ['Prapor', 'Ref', 'BTR Driver']);
});

test('KORD BREACH gets a separate view while retaining each task original trader', () => {
  const tasks = [
    { ...makeTask('kord-prapor'), name: '[KORD BREACH] Cast the Net', trader: { name: 'Prapor' } },
    { ...makeTask('kord-mechanic'), name: '[KORD BREACH] Reverse Gear', trader: { name: 'Mechanic' } },
    { ...makeTask('kord-suffix'), name: 'Key to understanding [KORD BREACH]', trader: { name: 'Fence' } },
    { ...makeTask('regular'), name: 'Debut', trader: { name: 'Prapor' } }
  ];
  const graph = buildQuestGraph({
    tasks,
    currentTrader: 'KORD BREACH',
    soloKappa: false,
    soloPendientes: false,
    completadas: []
  });

  assert.deepEqual(getQuestTraders(tasks), ['Prapor', 'Fence', 'Mechanic', 'KORD BREACH']);
  assert.deepEqual(new Set(graph.nodos.map((node) => node.id)), new Set(['kord-prapor', 'kord-mechanic', 'kord-suffix']));
  assert.deepEqual(new Set(graph.nodos.map((node) => node.trader.name)), new Set(['Prapor', 'Mechanic', 'Fence']));
});

test('tarkov.help normalization preserves existing progress IDs and maps Kappa prerequisites', () => {
  const legacyTasks = [
    {
      ...makeTask('legacy-start'),
      name: 'Debut',
      normalizedName: 'old-debut-slug',
      trader: { name: 'Prapor' }
    }
  ];
  const tasks = normalizeTarkovHelpTasks([
    {
      id: 1,
      name: 'Debut',
      seo_link: 'debut',
      trader_slug: 'prapor',
      kappa_req: false,
      parent_quests: [],
      mapping_quests: []
    },
    {
      id: 2,
      name: 'A Kappa quest',
      seo_link: 'a-kappa-quest',
      trader_slug: 'fence',
      kappa_req: true,
      parent_quests: [{ id: 1, name: 'Debut', trader_slug: 'prapor' }],
      mapping_quests: []
    }
  ], legacyTasks);

  assert.equal(tasks[0].id, 'legacy-start');
  assert.equal(tasks[1].id, 'tarkovhelp-2');
  assert.equal(tasks[1].trader.name, 'Fence');
  assert.equal(tasks[1].kappaRequired, true);
  assert.deepEqual(tasks[1].taskRequirements, [
    { task: { id: 'legacy-start', name: 'Debut' }, status: [] }
  ]);
});
