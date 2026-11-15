import { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  GAME_MODE_LABELS,
  PLAYABLE_GAME_MODES
} from '../../lib/gameModePreferences';
import { fetchCollectorItemAssets, fetchKappaTasks } from './kappaApi';
import { getQuestTraders, TRADER_STYLES, collectorItemsList } from './kappaData';
import {
  readActiveMode,
  readCollectorProgress,
  readProgress,
  saveActiveMode,
  saveCloudProgress,
  loadCloudProgress,
  saveCollectorProgress,
  saveLocalProgress
} from './kappaStorage';
import {
  QUEST_CARD_HEIGHT,
  QUEST_CARD_WIDTH,
  buildQuestGraph,
  getFittedTreeTransform,
  getQuestGraphBounds,
  getAvailableTaskIds,
  getCompletionTaskRequirementIds,
  getInitialTreePan,
  normalizeCollectorName
} from './kappaUtils';
import QuestOptimizerModule from './QuestOptimizerModule';

export default function KappaTree({ onViewChange, session, initialTool = 'tree' }) {
  const { t, i18n } = useTranslation();
  const [modoJuego, setModoJuego] = useState(readActiveMode);

  const [todasLasMisiones, setTodasLasMisiones] = useState([]);
  const [currentTrader, setCurrentTrader] = useState('Prapor');
  const [searchQuery, setSearchQuery] = useState('');
  const [soloKappa, setSoloKappa] = useState(false);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [activeTool, setActiveTool] = useState(initialTool);
  const [collectorOpen, setCollectorOpen] = useState(false);
  const [statsPanelOpen, setStatsPanelOpen] = useState(false);
  const [collectorItems, setCollectorItems] = useState(() => readCollectorProgress(readActiveMode()));
  const [collectorSearch, setCollectorSearch] = useState('');
  const [collectorItemAssets, setCollectorItemAssets] = useState({});
  const modeLabel = GAME_MODE_LABELS[modoJuego] || modoJuego;
  const questTraders = useMemo(
    () => getQuestTraders(todasLasMisiones),
    [todasLasMisiones]
  );

  const [completadas, setCompletadas] = useState(() => readProgress(readActiveMode()));

  const matrixRef = useRef(null);
  const pinchRef = useRef(null);
  const suppressSaveRef = useRef(false);
  const [zoom, setZoom] = useState(0.8);
  const [pan, setPan] = useState(getInitialTreePan);
  const [isDown, setIsDown] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    saveActiveMode(modoJuego);
  }, [modoJuego]);

  useEffect(() => {
    saveCollectorProgress(modoJuego, collectorItems);
  }, [collectorItems, modoJuego]);

  useEffect(() => {
    let cancelled = false;

    fetchCollectorItemAssets({
      locale: i18n.resolvedLanguage,
      gameMode: modoJuego
    })
      .then((assets) => {
        if (cancelled) return;
        setCollectorItemAssets(assets);
      })
      .catch((loadError) => {
        console.error(loadError);
      });

    return () => {
      cancelled = true;
    };
  }, [i18n.resolvedLanguage, modoJuego]);

  useEffect(() => {
    let cancelled = false;

    const loadProgress = async () => {
      setSyncError(null);

      if (!session?.user?.id) {
        suppressSaveRef.current = false;
        setSyncLoading(false);
        setCompletadas(readProgress(modoJuego));
        return;
      }

      suppressSaveRef.current = true;
      setSyncLoading(true);

      let cloudProgress;
      try {
        cloudProgress = await loadCloudProgress(session.user.id, modoJuego);
      } catch (loadError) {
        if (cancelled) return;
        console.error(loadError);
        setSyncError(t('kappa.errors.cloudLoad'));
        setCompletadas(readProgress(modoJuego));
        setSyncLoading(false);
        suppressSaveRef.current = false;
        return;
      }

      if (cancelled) return;

      if (cloudProgress) {
        setCompletadas(cloudProgress);
      } else {
        const localProgress = readProgress(modoJuego);
        setCompletadas(localProgress);

        try {
          await saveCloudProgress(session.user.id, modoJuego, localProgress);
        } catch (saveError) {
          if (!cancelled) {
            console.error(saveError);
            setSyncError(t('kappa.errors.cloudCreate'));
          }
        }
      }

      if (!cancelled) {
        setSyncLoading(false);
        window.setTimeout(() => {
          if (!cancelled) suppressSaveRef.current = false;
        }, 0);
      }
    };

    loadProgress();

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, modoJuego, t]);

  useEffect(() => {
    if (suppressSaveRef.current || syncLoading) return;

    if (!session?.user?.id) {
      saveLocalProgress(modoJuego, completadas);
      return;
    }

    let cancelled = false;

    saveCloudProgress(session.user.id, modoJuego, completadas).catch((saveError) => {
      if (cancelled) return;
      console.error(saveError);
      setSyncError(t('kappa.errors.cloudSync'));
    });

    return () => {
      cancelled = true;
    };
  }, [completadas, modoJuego, session?.user?.id, syncLoading, t]);

  useEffect(() => {
    let cancelled = false;

    fetchKappaTasks({
      locale: i18n.resolvedLanguage,
      gameMode: modoJuego
    })
      .then((tasks) => {
        if (cancelled) return;
        setTodasLasMisiones(tasks);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setError(t('kappa.errors.centralApi'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [i18n.resolvedLanguage, modoJuego, t]);

  const cambiarModoJuego = (nuevoModo) => {
    if (nuevoModo === modoJuego) return;

    if (session?.user?.id) {
      suppressSaveRef.current = true;
      setSyncLoading(true);
    } else {
      saveLocalProgress(modoJuego, completadas);
      setCompletadas(readProgress(nuevoModo));
    }

    saveActiveMode(nuevoModo);

    setModoJuego(nuevoModo);
    setCollectorItems(readCollectorProgress(nuevoModo));
    setCollectorSearch('');
    setSoloPendientes(false);
    setSearchQuery('');
  };

  const obtenerPrerequisitosRecursivos = (misionId) => {
    const mapa = new Map(todasLasMisiones.map((m) => [m.id, m]));
    const visitadas = new Set();

    const recorrer = (id) => {
      const mision = mapa.get(id);
      if (!mision) return;

      getCompletionTaskRequirementIds(mision).forEach((requisitoId) => {
        if (!requisitoId || visitadas.has(requisitoId)) return;

        visitadas.add(requisitoId);
        recorrer(requisitoId);
      });
    };

    recorrer(misionId);
    return Array.from(visitadas);
  };

  const obtenerDependientesRecursivos = (misionId) => {
    const visitadas = new Set();

    const recorrer = (id) => {
      const hijas = todasLasMisiones.filter((mision) =>
        getCompletionTaskRequirementIds(mision).includes(id)
      );

      hijas.forEach((hija) => {
        if (visitadas.has(hija.id)) return;

        visitadas.add(hija.id);
        recorrer(hija.id);
      });
    };

    recorrer(misionId);
    return Array.from(visitadas);
  };

  const completarMisionConPrevias = (misionId) => {
    const previas = obtenerPrerequisitosRecursivos(misionId);

    setCompletadas((prev) => {
      const nuevas = new Set(prev);
      previas.forEach((id) => nuevas.add(id));
      nuevas.add(misionId);
      return Array.from(nuevas);
    });
  };

  const desmarcarRamaCompleta = (misionId) => {
    const previas = obtenerPrerequisitosRecursivos(misionId);
    const dependientes = obtenerDependientesRecursivos(misionId);

    const idsAEliminar = new Set([
      misionId,
      ...previas,
      ...dependientes
    ]);

    setCompletadas((prev) => prev.filter((id) => !idsAEliminar.has(id)));
  };

  const toggleMision = (id) => {
    if (completadas.includes(id)) {
      desmarcarRamaCompleta(id);
    } else {
      completarMisionConPrevias(id);
    }
  };

  const resetearProgreso = () => {
    const confirmar = window.confirm(
      t('kappa.confirm.resetProgress', { mode: modeLabel })
    );

    if (!confirmar) return;

    setCompletadas([]);

    if (!session?.user?.id) {
      saveLocalProgress(modoJuego, []);
    }
  };

  const toggleCollectorItem = (itemId) => {
    setCollectorItems((current) => ({
      ...current,
      [itemId]: !current[itemId]
    }));
  };

  const resetCollectorItems = () => {
    const confirmar = window.confirm(
      t('kappa.confirm.resetCollector', { mode: modeLabel })
    );

    if (!confirmar) return;
    setCollectorItems({});
  };

  const handleSearchChange = (e) => {
    const queryText = e.target.value;
    setSearchQuery(queryText);

    if (queryText.trim() === '') return;

    const misionEncontrada = todasLasMisiones.find(
      (m) =>
        m.name &&
        m.name.toLowerCase().includes(queryText.toLowerCase()) &&
        (soloKappa ? m.kappaRequired : true) &&
        (soloPendientes ? !completadas.includes(m.id) : true)
    );

    if (misionEncontrada?.trader?.name) {
      const traderDestino = misionEncontrada.trader.name;

      if (questTraders.includes(traderDestino) && traderDestino !== currentTrader) {
        setCurrentTrader(traderDestino);
      }
    }
  };

  const arbolEstructurado = useMemo(() => {
    if (!todasLasMisiones.length) return { nodos: [], conexiones: [] };

    return buildQuestGraph({
      tasks: todasLasMisiones,
      currentTrader,
      soloKappa,
      soloPendientes,
      completadas
    });
  }, [completadas, currentTrader, soloKappa, soloPendientes, todasLasMisiones]);
  const graphBounds = getQuestGraphBounds(arbolEstructurado.nodos);
  const graphMinX = graphBounds?.minX ?? null;
  const graphMinY = graphBounds?.minY ?? null;
  const graphMaxX = graphBounds?.maxX ?? null;
  const graphMaxY = graphBounds?.maxY ?? null;

  const misionesDisponibles = useMemo(
    () => getAvailableTaskIds(todasLasMisiones, completadas),
    [completadas, todasLasMisiones]
  );

  useEffect(() => {
    const fitGraph = () => {
      const viewport = matrixRef.current;
      if (!viewport || graphMinX == null) return;

      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      const reservedRight = width >= 900 ? 330 : 0;
      const fitted = getFittedTreeTransform({
        bounds: {
          minX: graphMinX,
          minY: graphMinY,
          maxX: graphMaxX,
          maxY: graphMaxY
        },
        viewportWidth: width,
        viewportHeight: height,
        reservedRight
      });

      setZoom(fitted.zoom);
      setPan(fitted.pan);
    };

    fitGraph();
    window.addEventListener('resize', fitGraph);
    return () => window.removeEventListener('resize', fitGraph);
  }, [currentTrader, graphMinX, graphMinY, graphMaxX, graphMaxY, modoJuego, soloKappa, soloPendientes]);

  useEffect(() => {
    let animationFrame = null;

    if (searchQuery.trim() !== '') {
      const nodoMatch = arbolEstructurado.nodos.find(
        (n) =>
          n.name &&
          n.name.toLowerCase().includes(searchQuery.toLowerCase())
      );

      if (nodoMatch) {
        const viewport = matrixRef.current;
        const width = viewport?.clientWidth || window.innerWidth;
        const height = viewport?.clientHeight || window.innerHeight;
        const reservedRight = width >= 900 ? 330 : 0;
        const centroPantallaX = (width - reservedRight) / 2;
        const centroPantallaY = height / 2;

        animationFrame = window.requestAnimationFrame(() => {
          setPan({
            x: centroPantallaX - (nodoMatch.x + QUEST_CARD_WIDTH / 2) * zoom,
            y: centroPantallaY - (nodoMatch.y + QUEST_CARD_HEIGHT / 2) * zoom
          });
        });
      }
    }

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
    };
  }, [arbolEstructurado.nodos, searchQuery, zoom]);

  const handleWheel = (e) => {
    e.preventDefault();

    const zoomFactor = 0.05;
    let newZoom = zoom - e.deltaY * zoomFactor * 0.01;
    newZoom = Math.max(0.3, Math.min(1.3, newZoom));

    setZoom(newZoom);
  };

  const handleMouseDown = (e) => {
    if (
      e.target.tagName === 'BUTTON' ||
      e.target.tagName === 'INPUT' ||
      e.target.tagName === 'A' ||
      e.target.closest?.('[data-fixed-panel="true"]')
    ) {
      return;
    }

    e.preventDefault();
    window.getSelection?.()?.removeAllRanges();
    setIsDown(true);

    setStartPan({
      x: e.clientX - pan.x,
      y: e.clientY - pan.y
    });
  };

  const handleMouseLeaveOrUp = () => setIsDown(false);

  const handleMouseMove = (e) => {
    if (!isDown) return;

    e.preventDefault();

    setPan({
      x: e.clientX - startPan.x,
      y: e.clientY - startPan.y
    });
  };

  const getTouchDistance = (touches) => {
    const [first, second] = touches;
    return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
  };

  const getTouchCenter = (touches) => {
    const [first, second] = touches;
    return {
      x: (first.clientX + second.clientX) / 2,
      y: (first.clientY + second.clientY) / 2
    };
  };

  const handleTouchStart = (event) => {
    if (
      event.target.tagName === 'BUTTON' ||
      event.target.tagName === 'INPUT' ||
      event.target.tagName === 'A' ||
      event.target.closest?.('[data-fixed-panel="true"]')
    ) {
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      setIsDown(true);
      setStartPan({
        x: touch.clientX - pan.x,
        y: touch.clientY - pan.y
      });
      pinchRef.current = null;
      return;
    }

    if (event.touches.length === 2) {
      event.preventDefault();
      setIsDown(false);
      const center = getTouchCenter(event.touches);
      pinchRef.current = {
        distance: getTouchDistance(event.touches),
        zoom,
        contentX: (center.x - pan.x) / zoom,
        contentY: (center.y - pan.y) / zoom
      };
    }
  };

  const handleTouchMove = (event) => {
    if (
      event.target.tagName === 'BUTTON' ||
      event.target.tagName === 'INPUT' ||
      event.target.tagName === 'A' ||
      event.target.closest?.('[data-fixed-panel="true"]')
    ) {
      return;
    }

    if (event.touches.length === 1 && isDown) {
      event.preventDefault();
      const touch = event.touches[0];
      setPan({
        x: touch.clientX - startPan.x,
        y: touch.clientY - startPan.y
      });
      return;
    }

    if (event.touches.length === 2 && pinchRef.current) {
      event.preventDefault();
      const center = getTouchCenter(event.touches);
      const scale = getTouchDistance(event.touches) / pinchRef.current.distance;
      const nextZoom = Math.max(0.3, Math.min(1.3, pinchRef.current.zoom * scale));

      setZoom(nextZoom);
      setPan({
        x: center.x - pinchRef.current.contentX * nextZoom,
        y: center.y - pinchRef.current.contentY * nextZoom
      });
    }
  };

  const handleTouchEnd = (event) => {
    if (event.touches.length === 0) {
      setIsDown(false);
      pinchRef.current = null;
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      setIsDown(true);
      setStartPan({
        x: touch.clientX - pan.x,
        y: touch.clientY - pan.y
      });
      pinchRef.current = null;
    }
  };

  const activeStyle = TRADER_STYLES[currentTrader] || TRADER_STYLES.DEFAULT;

  const totalMisiones = todasLasMisiones.length;

  const totalMisionesCompletadas = todasLasMisiones.filter((mision) =>
    completadas.includes(mision.id)
  ).length;

  const totalMisionesKappa = todasLasMisiones.filter(
    (mision) => mision.kappaRequired
  ).length;

  const totalMisionesKappaCompletadas = todasLasMisiones.filter(
    (mision) => mision.kappaRequired && completadas.includes(mision.id)
  ).length;

  const totalMisionesPendientes = totalMisiones - totalMisionesCompletadas;

  const totalMisionesKappaPendientes =
    totalMisionesKappa - totalMisionesKappaCompletadas;

  const totalCollectorItems = collectorItemsList.length;
  const totalCollectorItemsCompletados = collectorItemsList.filter((item) => collectorItems[item.id]).length;
  const collectorProgressPercent = totalCollectorItems
    ? Math.round((totalCollectorItemsCompletados / totalCollectorItems) * 100)
    : 0;
  const collectorItemsFiltrados = collectorItemsList.filter((item) => {
    const query = collectorSearch.trim().toLowerCase();
    if (!query) return true;
    return `${item.name} ${item.hint}`.toLowerCase().includes(query);
  });

  const statPanelStyle = {
    position: 'absolute',
    right: '2rem',
    bottom: '2rem',
    zIndex: 50,
    width: '290px',
    backgroundColor: 'rgba(10,10,10,0.92)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px',
    padding: '1.25rem',
    boxShadow: '0 20px 50px rgba(0,0,0,0.65)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    pointerEvents: 'auto',
    userSelect: 'none',
    WebkitUserSelect: 'none'
  };

  const statRowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.35rem 0',
    borderBottom: '1px solid rgba(255,255,255,0.04)'
  };

  const statLabelStyle = {
    color: 'var(--tk-text-muted)',
    fontSize: '0.76rem',
    fontWeight: '700',
    letterSpacing: '0.5px'
  };

  const statValueStyle = {
    color: 'var(--tk-green)',
    fontSize: '0.85rem',
    fontWeight: '900'
  };

  const filterButtonStyle = (active) => ({
    width: '100%',
    marginTop: '0.6rem',
    backgroundColor: active
      ? 'rgba(26,176,21,0.18)'
      : 'rgba(255,255,255,0.035)',
    border: `1px solid ${
      active ? 'var(--tk-green)' : 'rgba(255,255,255,0.08)'
    }`,
    borderRadius: '8px',
    color: active ? 'var(--tk-green)' : '#d7d7d7',
    fontWeight: '900',
    letterSpacing: '0.7px',
    cursor: 'pointer',
    fontFamily: "'Rajdhani', sans-serif",
    padding: '0.65rem',
    boxShadow: active ? '0 0 16px rgba(26,176,21,0.18)' : 'none'
  });

  const modeButtonStyle = (active) => ({
    flex: 1,
    backgroundColor: active
      ? 'var(--tk-green)'
      : 'rgba(255,255,255,0.035)',
    border: `1px solid ${
      active ? 'var(--tk-green)' : 'rgba(255,255,255,0.08)'
    }`,
    borderRadius: '8px',
    color: active ? '#061006' : '#d7d7d7',
    fontWeight: '900',
    letterSpacing: '1px',
    cursor: 'pointer',
    fontFamily: "'Rajdhani', sans-serif",
    padding: '0.55rem',
    boxShadow: active ? '0 0 18px rgba(26,176,21,0.28)' : 'none'
  });

  if (activeTool === 'optimizer') {
    return (
      <QuestOptimizerModule
        session={session}
        onViewChange={(nextView) => {
          if (nextView === 'home') {
            setActiveTool('tree');
            return;
          }

          onViewChange(nextView);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
          fontFamily: "'Rajdhani', sans-serif"
        }}
      >
        <p
          style={{
            letterSpacing: '2px',
            color: 'var(--tk-green)',
            fontSize: '1.5rem',
            textTransform: 'uppercase'
          }}
        >
          {t('kappa.loading')}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: '4rem',
          color: '#ff6b6b',
          fontFamily: "'Rajdhani', sans-serif"
        }}
      >
        {error}
      </div>
    );
  }

  return (
    <div
      className="terminal-panel kappa-mobile-root"
      style={{
        padding: '2rem 1rem 0 1rem',
        width: '100%',
        maxWidth: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: "'Rajdhani', sans-serif"
      }}
    >
      <div
        className="kappa-mobile-header"
        style={{
          width: '100%',
          maxWidth: '1600px',
          margin: '0 auto',
          zIndex: 10,
          paddingBottom: '1rem'
        }}
      >
        <button
          onClick={() => onViewChange('home')}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--tk-green)',
            fontSize: '1rem',
            cursor: 'pointer',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontWeight: '600',
            letterSpacing: '1px'
          }}
        >
          {t('common.backToTerminal')}
        </button>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}
        >
          <div style={{ flex: '1 1 760px' }}>
            <h2
              style={{
                fontSize: '2.2rem',
                letterSpacing: '1px',
                margin: 0,
                fontWeight: '700'
              }}
            >
              {t('kappa.title')}
            </h2>

            <p
              style={{
                color: 'var(--tk-text-muted)',
                margin: '5px 0 0 0',
                fontSize: '0.95rem'
              }}
            >
              {t('kappa.subtitle')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => setActiveTool('optimizer')}
              style={{
                backgroundColor: 'rgba(26,176,21,0.08)',
                border: '1px solid rgba(26,176,21,0.24)',
                borderRadius: '8px',
                color: 'var(--tk-green)',
                padding: '10px 14px',
                cursor: 'pointer',
                fontFamily: "'Rajdhani', sans-serif",
                fontSize: '0.92rem',
                fontWeight: '900',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap'
              }}
            >
              {t('kappa.optimizerButton')}
            </button>

            <input
              type="text"
              placeholder={t('kappa.searchPlaceholder')}
              value={searchQuery}
              onChange={handleSearchChange}
              style={{
                backgroundColor: 'rgba(15,15,15,0.8)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '8px',
                padding: '10px 14px',
                color: '#fff',
                fontSize: '1rem',
                width: '280px',
                outline: 'none'
              }}
            />
          </div>
        </div>

        <div className="kappa-mobile-trader-select">
          <label htmlFor="kappa-trader-select">{t('kappa.traderLabel')}</label>
          <select
            id="kappa-trader-select"
            value={currentTrader}
            onChange={(event) => {
              setCurrentTrader(event.target.value);
            }}
          >
            {questTraders.map((tName) => (
              <option key={tName} value={tName}>
                {tName.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div
          className="kappa-trader-tabs"
          style={{
            display: 'flex',
            gap: '0.5rem',
            overflowX: 'auto',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            paddingBottom: '0.5rem'
          }}
        >
          {questTraders.map((tName) => {
            const esActivo = currentTrader === tName;
            const tStyle = TRADER_STYLES[tName] || TRADER_STYLES.DEFAULT;

            return (
              <button
                key={tName}
                onClick={() => {
                  setCurrentTrader(tName);
                }}
                style={{
                  backgroundColor: esActivo
                    ? 'rgba(255,255,255,0.03)'
                    : 'transparent',
                  border: 'none',
                  borderBottom: esActivo
                    ? `2px solid ${tStyle.color}`
                    : '2px solid transparent',
                  color: esActivo ? '#fff' : 'var(--tk-text-muted)',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: '700',
                  letterSpacing: '1px',
                  transition: 'all 0.3s'
                }}
              >
                {tName.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="kappa-mobile-matrix"
        ref={matrixRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeaveOrUp}
        onMouseUp={handleMouseLeaveOrUp}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          flex: 1,
          width: '100vw',
          marginLeft: 'calc(-50vw + 50%)',
          marginRight: 'calc(-50vw + 50%)',
          position: 'relative',
          overflow: 'hidden',
          cursor: isDown ? 'grabbing' : 'grab',
          backgroundColor: '#080a08',
          touchAction: 'none'
        }}
      >
        {collectorOpen && (
          <CollectorPanel
            mode={modeLabel}
            items={collectorItemsFiltrados}
            allItems={collectorItemsList}
            completed={collectorItems}
            itemAssets={collectorItemAssets}
            search={collectorSearch}
            progressPercent={collectorProgressPercent}
            completedCount={totalCollectorItemsCompletados}
            totalCount={totalCollectorItems}
            onSearchChange={setCollectorSearch}
            onToggleItem={toggleCollectorItem}
            onReset={resetCollectorItems}
            onClose={() => setCollectorOpen(false)}
          />
        )}

        <aside className={`kappa-mobile-stats ${statsPanelOpen ? 'is-open' : ''}`} data-fixed-panel="true" style={statPanelStyle}>
          <button
            type="button"
            className="kappa-mobile-stats-toggle"
            onClick={() => setStatsPanelOpen((open) => !open)}
          >
            <span>{modeLabel} / {t('kappa.panel.statsTitle')}</span>
            <span aria-hidden="true">{statsPanelOpen ? 'v' : '^'}</span>
          </button>

          <div className="kappa-mobile-stats-body">
            <div
              style={{
                display: 'flex',
                gap: '0.5rem',
                marginBottom: '0.9rem'
              }}
            >
              {PLAYABLE_GAME_MODES.map((mode) => (
                <button
                  key={mode}
                  onClick={() => cambiarModoJuego(mode)}
                  style={modeButtonStyle(modoJuego === mode)}
                >
                  {GAME_MODE_LABELS[mode]}
                </button>
              ))}
            </div>

            <div
              style={{
                marginBottom: '1rem',
                padding: '0.55rem 0.7rem',
                borderRadius: '8px',
                backgroundColor: 'rgba(255,255,255,0.035)',
                border: '1px solid rgba(255,255,255,0.06)',
                color: 'var(--tk-text-muted)',
                fontSize: '0.75rem',
                fontWeight: '800',
                letterSpacing: '0.7px',
                textAlign: 'center'
              }}
            >
              {t('kappa.panel.activeProfile')}: <span style={{ color: 'var(--tk-green)' }}>{modeLabel}</span>
            </div>

          <div
            style={{
              marginBottom: '1rem',
              padding: '0.55rem 0.7rem',
              borderRadius: '8px',
              backgroundColor: session?.user?.id
                ? 'rgba(26,176,21,0.07)'
                : 'rgba(255,207,102,0.075)',
              border: `1px solid ${
                syncError
                  ? 'rgba(255,107,107,0.35)'
                  : session?.user?.id
                  ? 'rgba(26,176,21,0.18)'
                  : 'rgba(255,207,102,0.22)'
              }`,
              color: syncError
                ? '#ff6b6b'
                : session?.user?.id
                ? 'var(--tk-green)'
                : '#ffcf66',
              fontSize: '0.72rem',
              fontWeight: '900',
              letterSpacing: '0.7px',
              textAlign: 'center'
            }}
          >
            {syncError ||
              (syncLoading
                ? t('kappa.panel.syncing')
                : session?.user?.id
                ? t('kappa.panel.cloudActive')
                : t('kappa.panel.localGuest'))}
          </div>

          <label
            onClick={() => setSoloKappa(!soloKappa)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              marginBottom: '0.7rem',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: '800',
              letterSpacing: '0.5px',
              userSelect: 'none'
            }}
          >
            <span
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                border: `2px solid ${
                  soloKappa ? 'var(--tk-green)' : 'rgba(255,255,255,0.25)'
                }`,
                backgroundColor: soloKappa ? 'var(--tk-green)' : 'transparent',
                boxShadow: soloKappa ? '0 0 12px rgba(26,176,21,0.35)' : 'none'
              }}
            />

            {t('kappa.panel.kappaOnly')}
          </label>

          <button
            onClick={() => setSoloPendientes(!soloPendientes)}
            style={filterButtonStyle(soloPendientes)}
          >
            {soloPendientes
              ? t('kappa.panel.showingIncomplete')
              : t('kappa.panel.showIncomplete')}
          </button>

          <h4
            style={{
              margin: '1rem 0 0.9rem 0',
              color: '#fff',
              fontSize: '0.95rem',
              fontWeight: '900',
              letterSpacing: '1px'
            }}
          >
            {t('kappa.panel.statsTitle')}
          </h4>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.profile')}:</span>
            <strong style={statValueStyle}>{modeLabel}</strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.total')}:</span>
            <strong style={statValueStyle}>{totalMisiones}</strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.completed')}:</span>
            <strong style={statValueStyle}>{totalMisionesCompletadas}</strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.remaining')}:</span>
            <strong style={{ ...statValueStyle, color: '#ffcf66' }}>
              {totalMisionesPendientes}
            </strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.kappaTotal')}:</span>
            <strong style={statValueStyle}>{totalMisionesKappa}</strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.kappaCompleted')}:</span>
            <strong style={statValueStyle}>{totalMisionesKappaCompletadas}</strong>
          </div>

          <div style={statRowStyle}>
            <span style={statLabelStyle}>{t('kappa.stats.kappaRemaining')}:</span>
            <strong style={{ ...statValueStyle, color: '#ffcf66' }}>
              {totalMisionesKappaPendientes}
            </strong>
          </div>

          <button
            onClick={resetearProgreso}
            style={{
              width: '100%',
              marginTop: '1rem',
              backgroundColor: 'var(--tk-green)',
              border: 'none',
              borderRadius: '8px',
              color: '#061006',
              fontWeight: '900',
              letterSpacing: '1px',
              cursor: 'pointer',
              fontFamily: "'Rajdhani', sans-serif",
              padding: '0.75rem'
            }}
          >
            {t('kappa.panel.resetProgress', { mode: modeLabel })}
          </button>
          </div>
        </aside>

        <div
          style={{
            position: 'absolute',
            transformOrigin: '0 0',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDown
              ? 'none'
              : 'transform 0.25s cubic-bezier(0.1, 0.8, 0.2, 1)',
            width: '1px',
            height: '1px'
          }}
        >
          <svg
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '8000px',
              height: '8000px',
              pointerEvents: 'none',
              overflow: 'visible'
            }}
          >
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(255,255,255,0.2)" />
              </marker>

              <marker
                id="arrow-active"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={activeStyle.color} />
              </marker>
            </defs>

            {arbolEstructurado.conexiones.map((linea) => (
              <path
                key={linea.id}
                d={`M ${linea.from.x} ${linea.from.y} C ${linea.from.x} ${
                  (linea.from.y + linea.to.y) / 2
                }, ${linea.to.x} ${(linea.from.y + linea.to.y) / 2}, ${
                  linea.to.x
                } ${linea.to.y}`}
                fill="none"
                stroke={
                  linea.activo ? activeStyle.color : 'rgba(166,181,151,0.22)'
                }
                strokeWidth={linea.activo ? '3' : '2.25'}
                markerEnd={linea.activo ? 'url(#arrow-active)' : 'url(#arrow)'}
                style={{
                  transition: 'stroke 0.4s, stroke-width 0.4s'
                }}
              />
            ))}
          </svg>

          {arbolEstructurado.nodos.map((mision) => {
            const esCompletada = completadas.includes(mision.id);
            const esCollector = mision.name?.toLowerCase() === 'collector';
            const questTraderStyle = TRADER_STYLES[mision.trader?.name] || activeStyle;

            const esDesbloqueada = misionesDisponibles.has(mision.id);

            const esMatchBuscador =
              searchQuery.trim() !== '' &&
              mision.name &&
              mision.name.toLowerCase().includes(searchQuery.toLowerCase());

            return (
              <div
                key={mision.id}
                className={`kappa-quest-node${esCompletada ? ' is-completed' : ''}${esMatchBuscador ? ' is-search-match' : ''}${mision.kappaRequired ? ' is-kappa' : ''}`}
                data-trader={mision.trader?.name || ''}
                style={{
                  position: 'absolute',
                  left: mision.x,
                  top: mision.y,
                  width: '340px',
                  height: '176px',
                  backgroundColor: esCompletada
                    ? 'rgba(19, 72, 28, 0.75)'
                    : 'rgba(20, 20, 20, 0.85)',
                  backgroundImage: esCompletada
                    ? 'linear-gradient(180deg, rgba(26,176,21,0.18) 0%, rgba(26,176,21,0.04) 100%)'
                    : `linear-gradient(145deg, rgba(24,27,24,0.98) 0%, rgba(11,13,12,0.97) 74%, ${questTraderStyle.bgGradient} 100%)`,
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: esMatchBuscador
                    ? `2px solid ${activeStyle.color}`
                    : `1px solid ${
                        esCompletada
                          ? 'var(--tk-green)'
                          : esDesbloqueada
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(255,255,255,0.06)'
                      }`,
                  borderLeft: `3px solid ${esCompletada ? 'var(--tk-green)' : questTraderStyle.color}`,
                  borderRadius: '9px',
                  padding: '0.8rem 0.9rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: esMatchBuscador
                    ? `0 0 30px ${activeStyle.color}40`
                    : esCompletada
                    ? '0 0 30px rgba(26,176,21,0.22)'
                    : '0 12px 28px rgba(0,0,0,0.44), inset 0 1px rgba(255,255,255,0.035)',
                  transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                  transform: esMatchBuscador ? 'scale(1.03)' : 'scale(1)',
                  opacity: 1
                }}
              >
                <div>
                    <div
                      className="kappa-node-meta"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                        marginBottom: '0.4rem'
                    }}
                  >
                    <span className="kappa-node-trader" style={{ color: questTraderStyle.color }}>
                      {mision.trader?.name || currentTrader}
                    </span>

                    <span className="kappa-node-tags">
                      {mision.kappaRequired && <span className="kappa-node-kappa">KAPPA</span>}
                      <span
                        className={`kappa-node-status${esCompletada ? ' is-completed' : esDesbloqueada ? ' is-ready' : ''}`}
                      >
                        {esCompletada
                          ? t('kappa.node.completedStatus', { mode: modeLabel })
                          : esDesbloqueada
                          ? t('kappa.node.availableStatus')
                          : t('kappa.node.lockedStatus')}
                      </span>
                    </span>
                  </div>

                  <h4
                    className="kappa-node-title"
                    style={{
                      fontSize: '1.12rem',
                      letterSpacing: '0.2px',
                      margin: 0,
                      color: '#ffffff',
                      fontWeight: '700',
                      lineHeight: 1.15
                    }}
                  >
                    {mision.name}
                  </h4>

                  {(mision.text || mision.objectives?.[0]?.description) && (
                    <p className="kappa-node-description">
                      {mision.text || mision.objectives?.[0]?.description}
                    </p>
                  )}

                  {esCollector && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCollectorOpen(true);
                      }}
                      style={{
                        marginTop: '0.65rem',
                        width: '100%',
                        backgroundColor: 'rgba(255,207,102,0.08)',
                        border: '1px solid rgba(255,207,102,0.28)',
                        borderRadius: '6px',
                        color: '#ffcf66',
                        padding: '0.45rem 0.55rem',
                        fontFamily: "'Rajdhani', sans-serif",
                        fontSize: '0.78rem',
                        fontWeight: '900',
                        letterSpacing: '0.7px',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      {t('kappa.collector.cardButton', {
                        completed: totalCollectorItemsCompletados,
                        total: totalCollectorItems,
                        percent: collectorProgressPercent
                      })}
                    </button>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    width: '100%'
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMision(mision.id);
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: esCompletada
                        ? 'var(--tk-green)'
                        : esDesbloqueada
                        ? 'rgba(255,255,255,0.05)'
                        : 'rgba(26,176,21,0.06)',
                      color: esCompletada
                        ? '#061006'
                        : esDesbloqueada
                        ? '#fff'
                        : activeStyle.color,
                      border: `1px solid ${
                        esCompletada
                          ? 'var(--tk-green)'
                          : esDesbloqueada
                          ? 'rgba(255,255,255,0.12)'
                          : `${activeStyle.color}55`
                      }`,
                      boxShadow: esCompletada
                        ? '0 0 18px rgba(26,176,21,0.35)'
                        : 'none',
                      padding: '8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: '900',
                      letterSpacing: '1px',
                      transition: 'all 0.3s'
                    }}
                    title={
                      esCompletada
                        ? t('kappa.node.uncompleteTitle', { mode: modeLabel })
                        : t('kappa.node.completeTitle', { mode: modeLabel })
                    }
                  >
                    {esCompletada
                      ? t('kappa.node.completedButton', { mode: modeLabel })
                      : t('kappa.node.completeButton')}
                  </button>

                  {mision.wikiLink && (
                    <a
                      href={mision.wikiLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: 'rgba(255,255,255,0.02)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#aaa',
                        width: '36px',
                        height: '34px',
                        borderRadius: '6px',
                        textDecoration: 'none',
                        fontSize: '0.95rem',
                        fontWeight: '700',
                        transition: 'all 0.3s'
                      }}
                      title={t('kappa.node.openWiki')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = activeStyle.color;
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor =
                          'rgba(255,255,255,0.08)';
                        e.currentTarget.style.color = '#aaa';
                      }}
                    >
                      ℹ
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CollectorPanel({
  mode,
  items,
  allItems,
  completed,
  itemAssets,
  search,
  progressPercent,
  completedCount,
  totalCount,
  onSearchChange,
  onToggleItem,
  onReset,
  onClose
}) {
  const { t } = useTranslation();

  return (
    <div
      className="collector-mobile-overlay"
      data-fixed-panel="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 5000,
        display: 'grid',
        placeItems: 'center',
        padding: '1.25rem',
        background: 'rgba(0,0,0,0.58)',
        pointerEvents: 'auto',
        cursor: 'default'
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onMouseMove={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <section
        className="collector-mobile-panel"
        style={{
          width: 'min(1040px, 100%)',
          height: 'min(760px, calc(100vh - 2.5rem))',
          backgroundColor: 'rgba(10,10,10,0.97)',
          border: '1px solid rgba(255,207,102,0.24)',
          borderRadius: '12px',
          boxShadow: '0 24px 70px rgba(0,0,0,0.72)',
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateRows: 'auto 1fr'
        }}
      >
      <div style={{ padding: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start' }}>
          <div>
            <p style={{ margin: 0, color: '#ffcf66', fontWeight: '900', letterSpacing: '2px', textTransform: 'uppercase' }}>
              {t('kappa.collector.eyebrow')}
            </p>
            <h3 style={{ margin: '0.2rem 0 0', color: '#fff', fontSize: '1.8rem', textTransform: 'uppercase' }}>
              {t('kappa.collector.title')}
            </h3>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--tk-text-muted)', lineHeight: 1.45 }}>
              {t('kappa.collector.subtitle', { mode })}
            </p>
          </div>

          <button type="button" onClick={onClose} style={collectorIconButtonStyle} title={t('common.close')}>
            X
          </button>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--tk-text-muted)', fontWeight: '900', marginBottom: '0.45rem' }}>
            <span>{t('kappa.collector.progress', { completed: completedCount, total: totalCount })}</span>
            <span style={{ color: '#ffcf66' }}>{progressPercent}%</span>
          </div>
          <div style={{ height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{ width: `${progressPercent}%`, height: '100%', background: '#ffcf66' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', marginTop: '1rem' }}>
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t('kappa.collector.searchPlaceholder')}
            style={{
              backgroundColor: 'rgba(15,15,15,0.9)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              color: '#fff',
              padding: '0.75rem 0.9rem',
              fontFamily: "'Rajdhani', sans-serif",
              fontWeight: '800',
              minWidth: 0
            }}
          />

          <button type="button" onClick={onReset} style={collectorSecondaryButtonStyle}>
            {t('kappa.collector.reset')}
          </button>
        </div>
      </div>

      <div style={{ padding: '1rem 1.25rem 1.25rem', overflowY: 'auto', minHeight: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 285px), 1fr))', gap: '0.65rem' }}>
          {items.map((item) => {
            const isDone = Boolean(completed[item.id]);
            const asset = itemAssets[normalizeCollectorName(item.apiName || item.name)] || itemAssets[normalizeCollectorName(item.name)];
            const imageSrc = asset?.iconLink || asset?.imageLink;

            return (
              <label
                key={item.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '54px 18px 1fr',
                  gap: '0.65rem',
                  alignItems: 'center',
                  backgroundColor: isDone ? 'rgba(26,176,21,0.08)' : 'rgba(255,255,255,0.035)',
                  border: `1px solid ${isDone ? 'rgba(26,176,21,0.24)' : 'rgba(255,255,255,0.07)'}`,
                  borderRadius: '8px',
                  padding: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                <span
                  style={{
                    width: '54px',
                    height: '54px',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(0,0,0,0.34)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: '6px',
                    padding: '5px'
                  }}
                >
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={item.name}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ color: '#ffcf66', fontSize: '0.68rem', fontWeight: '900' }}>
                      {t('kappa.collector.fallbackIcon')}
                    </span>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => onToggleItem(item.id)}
                />
                <span>
                  <strong style={{ display: 'block', color: isDone ? 'var(--tk-green)' : '#fff', lineHeight: 1.25 }}>
                    {item.name}
                  </strong>
                  <span style={{ display: 'block', color: 'var(--tk-text-muted)', fontSize: '0.8rem', lineHeight: 1.35, marginTop: '0.25rem' }}>
                    {item.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {items.length === 0 && (
          <p style={{ color: 'var(--tk-text-muted)', margin: 0 }}>
            {t('kappa.collector.empty')}
          </p>
        )}

        <p style={{ color: 'var(--tk-text-muted)', lineHeight: 1.45, margin: '1rem 0 0', fontSize: '0.85rem' }}>
          {t('kappa.collector.footer', { total: allItems.length })}
        </p>
      </div>
      </section>
    </div>
  );
}

const collectorIconButtonStyle = {
  width: '34px',
  height: '34px',
  backgroundColor: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '8px',
  color: '#fff',
  cursor: 'pointer',
  fontFamily: "'Rajdhani', sans-serif",
  fontWeight: '900'
};

const collectorSecondaryButtonStyle = {
  backgroundColor: 'rgba(255,207,102,0.08)',
  border: '1px solid rgba(255,207,102,0.28)',
  borderRadius: '8px',
  color: '#ffcf66',
  padding: '0.75rem 0.95rem',
  cursor: 'pointer',
  fontFamily: "'Rajdhani', sans-serif",
  fontWeight: '900',
  letterSpacing: '1px'
};
