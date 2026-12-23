window.__ModuleLoader__.load({
  id: 'dsh-media-player',
  factory(require) {
    var module = { exports: {} }
    var exports = module.exports

    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    /** Locale namespace of this bundle; every visible string lives here. */
    const NS = 'mediaPlayer'
    const STYLE_ID = 'dsh-media-player-style'
    /** Implementation id: the document renderer registration and its slot key. */
    const RENDERER_ID = 'dsh-media-player/media'

    const MESSAGES = {
      ru: {
        'title': 'Плеер',
        'loading': 'Загружаю файл…',
        'failed.read': 'Не удалось прочитать файл из рабочей области.',
        'failed.playback': 'Браузер не смог воспроизвести этот файл — возможно, кодек не поддерживается.',
        'unsupported': 'Плеер не знает этот формат файла.',
        'video.aria': 'Видео: {name}',
        'audio.aria': 'Аудио: {name}',
        'audio.title': 'Аудиофайл',
      },
      en: {
        'title': 'Player',
        'loading': 'Loading file…',
        'failed.read': 'Could not read the file from the workspace.',
        'failed.playback': 'The browser could not play this file — the codec may be unsupported.',
        'unsupported': 'The player does not recognize this file format.',
        'video.aria': 'Video: {name}',
        'audio.aria': 'Audio: {name}',
        'audio.title': 'Audio file',
      },
      zh: {
        'title': '播放器',
        'loading': '正在加载文件…',
        'failed.read': '无法从工作区读取该文件。',
        'failed.playback': '浏览器无法播放此文件——可能不支持该编码格式。',
        'unsupported': '播放器不认识此文件格式。',
        'video.aria': '视频：{name}',
        'audio.aria': '音频：{name}',
        'audio.title': '音频文件',
      },
    }

    /**
     * Suffix → media description. Both maps are ordinal: extension band beats
     * the shipped text fallback, and every suffix is binary so the preview does
     * not offer a plain-text view for media bytes.
     */
    const MEDIA_TYPES = {
      'mp4': { kind: 'video', type: 'video/mp4' },
      'm4v': { kind: 'video', type: 'video/x-m4v' },
      'mov': { kind: 'video', type: 'video/quicktime' },
      'webm': { kind: 'video', type: 'video/webm' },
      'ogv': { kind: 'video', type: 'video/ogg' },
      'mp3': { kind: 'audio', type: 'audio/mpeg' },
      'm4a': { kind: 'audio', type: 'audio/mp4' },
      'm4b': { kind: 'audio', type: 'audio/mp4' },
      'aac': { kind: 'audio', type: 'audio/aac' },
      'wav': { kind: 'audio', type: 'audio/wav' },
      'ogg': { kind: 'audio', type: 'audio/ogg' },
      'oga': { kind: 'audio', type: 'audio/ogg' },
      'opus': { kind: 'audio', type: 'audio/ogg' },
      'flac': { kind: 'audio', type: 'audio/flac' },
      'weba': { kind: 'audio', type: 'audio/webm' },
    }
    const EXTENSIONS = Object.keys(MEDIA_TYPES)

    const CSS = `
.dsmp-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  font-family: var(--dsh-font-family, inherit);
  color: var(--dsw-alias-label-primary, #e8e8e8);
}
.dsmp-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}
.dsmp-video {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08));
  outline: none;
}
.dsmp-video:focus-visible {
  box-shadow: 0 0 0 2px var(--dsw-alias-brand-primary, #4c8dff);
}
.dsmp-audio-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}
.dsmp-audio-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.14));
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1, rgba(127, 127, 127, 0.06));
}
.dsmp-audio-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.dsmp-audio-glyph {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-brand-primary, #4c8dff);
}
.dsmp-audio-meta { min-width: 0; }
.dsmp-audio-name {
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  color: var(--dsw-alias-label-primary, #eceff3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsmp-audio-sub {
  margin-top: 2px;
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-secondary, #c9cdd2);
  font-variant-numeric: tabular-nums;
}
.dsmp-audio {
  width: 100%;
  display: block;
}
.dsmp-status {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 120px;
  padding: 24px;
  text-align: center;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #c9cdd2);
}
.dsmp-status[data-failed='1'] { color: var(--dsw-alias-state-error-primary, #ff6b6b); }
`

    /** Register this bundle's stylesheet and return the cleanup that removes it. */
    function mountStyle() {
      if (typeof document === 'undefined') return undefined
      if (document.getElementById(STYLE_ID)) return undefined
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
      return () => {
        style.remove()
      }
    }

    /** Translator bound to the harness locale service with a Russian fallback dictionary. */
    function makeTranslator(translate) {
      return (key, vars) => {
        let text = null
        if (typeof translate === 'function') {
          try {
            text = translate(key)
          } catch {
            text = null
          }
        }
        if (text === null || text === undefined || text === key) text = MESSAGES.ru[key] ?? key
        return vars
          ? String(text).replace(/\{(\w+)\}/g, (match, name) => (vars[name] === undefined ? match : String(vars[name])))
          : String(text)
      }
    }

    /** Decoded final path segment of a file resource address. */
    function fileNameOf(address) {
      const text = typeof address === 'string' ? address : ''
      const segment = text.split(/[/\\]/).filter(Boolean).pop() || ''
      try {
        return decodeURIComponent(segment)
      } catch {
        return segment
      }
    }

    /** Lowercased suffix of a file name, without the dot. */
    function extensionOf(name) {
      const cut = name.lastIndexOf('.')
      return cut < 0 ? '' : name.slice(cut + 1).toLowerCase()
    }

    /** Human byte count in the host's compact style. */
    function humanBytes(bytes) {
      if (!(bytes >= 0)) return ''
      if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' GB'
      if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB'
      if (bytes >= 1024) return Math.round(bytes / 1024) + ' KB'
      return bytes + ' B'
    }

    /** Seconds as m:ss or h:mm:ss. */
    function formatDuration(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return ''
      const total = Math.round(seconds)
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const secs = total % 60
      const pad = (value) => String(value).padStart(2, '0')
      return hours > 0 ? hours + ':' + pad(minutes) + ':' + pad(secs) : minutes + ':' + pad(secs)
    }

    /** Speaker glyph for the audio card. */
    function AudioGlyph() {
      return h('svg', {
        viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { d: 'M4 9.5v5h3.2l4.3 3.6V5.9L7.2 9.5H4z' }),
        h('path', { d: 'M15 8.6a4.6 4.6 0 0 1 0 6.8' }),
        h('path', { d: 'M17.6 6a8 8 0 0 1 0 12' }),
      )
    }

    /** Centered one-line status (loading, unreadable file, unsupported codec). */
    function StatusLine({ text, failed }) {
      return h('div', { className: 'dsmp-status', 'data-failed': failed ? '1' : '0', role: failed ? 'alert' : 'status' }, text)
    }

    /** Built-in player body for one video or audio file. */
    const MediaBody = React.memo(function MediaBody(props) {
      const t = makeTranslator(props && props.t)
      const resourceAddress = props.resourceAddress || ''
      const content = props.content
      const name = useMemo(() => fileNameOf(resourceAddress), [resourceAddress])
      const media = useMemo(() => MEDIA_TYPES[extensionOf(name)], [name])
      const bytes = content && content.kind === 'bytes' ? content.data : null
      const [source, setSource] = useState(null)
      const [failed, setFailed] = useState('')
      const [duration, setDuration] = useState(null)
      const [size, setSize] = useState(null)

      useEffect(() => {
        if (!media || !bytes) {
          setSource(null)
          return undefined
        }
        let url
        try {
          url = URL.createObjectURL(new Blob([bytes], { type: media.type }))
        } catch {
          setFailed('read')
          return undefined
        }
        setSize(bytes.byteLength)
        setSource(url)
        return () => {
          try {
            URL.revokeObjectURL(url)
          } catch {
            /* revoked already */
          }
        }
      }, [bytes, media])

      useEffect(() => {
        setFailed('')
        setDuration(null)
      }, [bytes, media])

      if (!media) return h(StatusLine, { text: t('unsupported'), failed: false })
      if (failed) return h(StatusLine, { text: t('failed.' + failed), failed: true })
      if (!bytes || !source) return h(StatusLine, { text: t('loading'), failed: false })

      if (media.kind === 'audio') {
        const parts = [formatDuration(duration), size === null ? '' : humanBytes(size)].filter(Boolean)
        return h('div', { className: 'dsmp-root' },
          h('div', { className: 'dsmp-audio-wrap' },
            h('div', { className: 'dsmp-audio-card' },
              h('div', { className: 'dsmp-audio-head' },
                h('span', { className: 'dsmp-audio-glyph' }, h(AudioGlyph)),
                h('div', { className: 'dsmp-audio-meta' },
                  h('div', { className: 'dsmp-audio-name', title: name }, name || t('audio.title')),
                  parts.length > 0 ? h('div', { className: 'dsmp-audio-sub' }, parts.join(' · ')) : null)),
              h('audio', {
                className: 'dsmp-audio',
                src: source,
                controls: true,
                preload: 'metadata',
                'aria-label': t('audio.aria', { name: name || t('audio.title') }),
                onLoadedMetadata: (event) => setDuration(event.currentTarget.duration),
                onError: () => setFailed('playback'),
              }))))
      }

      return h('div', { className: 'dsmp-root' },
        h('div', { className: 'dsmp-stage' },
          h('video', {
            className: 'dsmp-video',
            src: source,
            controls: true,
            playsInline: true,
            preload: 'metadata',
            'aria-label': t('video.aria', { name: name || 'video' }),
            onLoadedMetadata: (event) => {
              setDuration(event.currentTarget.duration)
              if (Number.isFinite(event.currentTarget.size)) setSize(event.currentTarget.size)
            },
            onError: () => setFailed('playback'),
          })))
    })

    /** Keeps one broken contribution from blanking the preview pane. */
    class MediaBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error) {
        try {
          console.warn('[media-player]', error)
        } catch {
          /* console may be unavailable */
        }
      }
      render() {
        if (this.state.error) return null
        return this.props.children
      }
    }

    /** Wrap a contribution so a render failure degrades to nothing. */
    function withBoundary(Component) {
      return function SafeMediaBody(props) {
        return h(MediaBoundary, null, h(Component, props))
      }
    }

    function apply(ctx) {
      const locale = ctx.get('locale')
      if (locale && typeof locale.register === 'function') {
        ctx.effect(() => locale.register(NS, MESSAGES), 'media-player: locale')
      }
      const bind = locale && typeof locale.bind === 'function' ? locale.bind(NS) : null
      const tr = makeTranslator(bind)

      ctx.effect(() => mountStyle(), 'media-player: styles')

      // A file renderer: claims the media suffixes at the extension band so the
      // preview's text fallback does not open them as binary text.
      ctx.effect(() => {
        const dispose = ctx.documentPreviews.register({
          id: RENDERER_ID,
          extensions: EXTENSIONS,
          binaryExtensions: EXTENSIONS,
          priority: 'extension',
          title: () => tr('title'),
          loading: 'bytes-complete',
        })
        return () => {
          if (typeof dispose === 'function') dispose()
        }
      }, 'media-player: document renderer')

      // The renderer's presentation, keyed by the same implementation id.
      ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
        name: 'sidebar.right.tab.document',
        key: RENDERER_ID,
        locale: NS,
      }, withBoundary(MediaBody))), 'media-player: preview body')
    }

    exports.inject = ['slots', 'documentPreviews']
    exports.apply = apply
    return module.exports
  },
})
