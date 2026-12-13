<script>
  // Gallery adapter for the fixed-grid branch of OtoHari PlayerView.
  import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Repeat,
    Shuffle,
    Radio,
    AudioLines,
    MicVocal,
    EllipsisVertical,
    ListMusic,
    Settings2,
    ChevronDown,
    Cast,
    Moon,
    Heart,
    ListPlus,
    Download,
    Star,
  } from '@lucide/svelte';
  import PlayerActionFace from './PlayerActionFace.svelte';
  import PlayerMetadata from './PlayerMetadata.svelte';
  import PlayerQuality from './PlayerQuality.svelte';
  import PlayerProgress from './PlayerProgress.svelte';
  import PlayerVolume from './PlayerVolume.svelte';
  import HardwareArtwork from './HardwareArtwork.svelte';
  import { isPlayerMetadata, usesFieldCaption, playerFields, playerWidgets } from './layout';
  import { deckKey } from './buttonStyle';
  let { tile, art, wide, cover, track, queue, playing } = $props();
  const name = $derived(tile.id.slice(7));
  const metadata = $derived(isPlayerMetadata(tile.id));
  const section = $derived({ ...tile, buttonStyle: tile.buttonStyle ?? deckKey(art, tile.id) });
  const caption = $derived(
    usesFieldCaption(tile.id) && tile.showLabel ? tile.labelName?.trim() || label(tile) : '',
  );
  const full = $derived(
    tile.artworkBehind &&
      tile.grid.w === 30 &&
      tile.grid.h === 40 &&
      !!tile.artworkStyle &&
      tile.artworkStyle !== 'cover',
  );
  const duration = 238,
    position = 84;
  const stamp = (seconds) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const values = $derived({
    ...track,
    heading: 'Now Playing',
    elapsed: stamp(position),
    duration: stamp(duration),
    remaining: '−' + stamp(duration - position),
    position: '2',
    count: '4',
  });
  const glyphs = {
    previous: SkipBack,
    next: SkipForward,
    repeat: Repeat,
    shuffle: Shuffle,
    'track-radio': Radio,
    levels: AudioLines,
    lyrics: MicVocal,
    more: EllipsisVertical,
    queue: ListMusic,
    'up-next': ListMusic,
    settings: Settings2,
    close: ChevronDown,
    output: Cast,
    sleep: Moon,
    favorite: Heart,
    playlist: ListPlus,
    download: Download,
    rating: Star,
  };
  function label(s) {
    return (
      s.title || [...playerFields, ...playerWidgets].find((f) => f.id === s.id)?.label || 'Text'
    );
  }
</script>

{#snippet action(s, stars = 0)}
  {@const key = s.id.slice(7)}
  {@const toggle = ['play', 'pause', 'toggle'].includes(key)}
  {@const pause = key === 'pause' || (key === 'toggle' && playing)}
  <span class="player-control">
    <PlayerActionFace
      section={s}
      glyph={toggle ? (pause ? Pause : Play) : glyphs[key]}
      label={toggle ? (pause ? 'Pause' : 'Play') : label(s)}
      playback={toggle ? (pause ? 'pause' : 'play') : undefined}
      fill={toggle ? pause || s.icon !== 'play' : stars > 0 && stars <= 3}
      engaged={key === 'toggle' && playing}
      defaultLabel={['playlist', 'download', 'up-next'].includes(key)}
    />
  </span>
{/snippet}

<div
  class="player-section"
  inert
  aria-hidden="true"
  data-section-id={tile.id}
  data-text-size={tile.textSize}
  data-info-style={tile.infoStyle}
  data-text-orientation={tile.textOrientation}
  data-align={tile.align ?? (metadata ? 'start' : 'center')}
  class:queue-tile={name === 'queue-panel'}
  data-media-backdrop={full || undefined}
  style:--field-lines={tile.maxLines}
  style:--reserved-lines={tile.reserveLines ? (tile.maxLines ?? 0) : 0}
  style:--cell-v-align={tile.vAlign}
  style:--field-padding={(tile.padding ?? 0) + 'px'}
>
  <div
    class="content"
    style:width={tile.contentWidth ? 'min(100%, max(44px, ' + tile.contentWidth + '%))' : undefined}
    style:--art-caption-space={caption ? '1.5rem' : undefined}
  >
    {#if caption && tile.labelPosition === 'above'}<span class="field-caption">{caption}</span>{/if}
    {#if name === 'volume'}
      <PlayerVolume {section} sample />
    {:else if name === 'seek' || name === 'timeline'}
      <PlayerProgress
        {section}
        session={{}}
        {track}
        {position}
        {duration}
        {playing}
        sample
        rotary={tile.rotary}
      />
    {:else if name === 'artwork'}
      {@const hardware = tile.artworkStyle && tile.artworkStyle !== 'cover'}
      <div class="hero" class:hardware-art={hardware}>
        {#if hardware}
          <HardwareArtwork
            {...tile}
            mechanism={tile.artworkStyle === 'record' ? 'turntable' : tile.artworkStyle}
            {wide}
            {full}
            finish={tile.artworkFinish}
            title={track.title}
            artist={track.artist}
            recordSpeed={tile.recordSpeed === 'lp'
              ? 100 / 3
              : tile.recordSpeed === 'single'
                ? 45
                : tile.recordSpeed}
            {playing}
            {position}
            {duration}
            {stamp}
            haptics="off"
            trackKey={cover}
          >
            <img class="sample-art cover" alt="" src={'art/' + cover + '.svg'} />
          </HardwareArtwork>
        {:else}
          <img class="sample-art" alt="" src={'art/' + cover + '.svg'} />
        {/if}
      </div>
    {:else if metadata}
      {@const value = name.startsWith('text')
        ? (tile.template ?? '{title} · {artist}').replace(/\{(\w+)\}/g, (token, k) =>
            Object.hasOwn(values, k) ? values[k] : token,
          )
        : values[name]}
      <div class="metadata-wrap"><PlayerMetadata {section} {value} /></div>
    {:else if name === 'track'}
      <div class="track-meta">
        <h1>{track.title}</h1>
        <p>{track.artist}</p>
        {#if tile.preview}<small>{track.album}</small>{/if}
      </div>
    {:else if ['elapsed', 'duration', 'remaining'].includes(name)}
      <p class="field-time">{values[name]}</p>
    {:else if name === 'quality'}
      <PlayerQuality {track} sample />
    {:else if name === 'transport' || name === 'modes'}
      <div class={name}>
        {#each name === 'transport' ? ['previous', 'toggle', 'next'] : ['repeat', 'shuffle'] as id}
          {@render action({
            ...section,
            id: 'player-' + id,
            icon: undefined,
            labelName: undefined,
            showLabel: name === 'modes' && tile.preview,
          })}
        {/each}
      </div>
    {:else if name === 'rating'}
      <div class="stars">
        {#each [1, 2, 3, 4, 5] as star}{@render action(
            { ...section, showLabel: false },
            star,
          )}{/each}
      </div>
    {:else if name === 'queue-panel'}
      <section class="embedded-queue">
        <div class="queue-title"><ListMusic size={18} /> Play queue</div>
        <div class="queue embedded-queue-scroll">
          <ol>
            {#each queue as item, i}
              <li>
                <span class="queue-entry" aria-current={i === 1 ? 'true' : undefined}>
                  {#if i === 1}<AudioLines size={18} />{:else}<span>{i + 1}</span>{/if}
                  <span><strong>{item[0]}</strong><small>{item[1]}</small></span>
                </span>
              </li>
            {/each}
          </ol>
        </div>
      </section>
    {:else if name === 'up-next'}
      <div class="up-next">
        {@render action(section)}
        {#if tile.preview}
          {#each queue.slice(2) as item}<div class="up-track">
              <strong>{item[0]}</strong><small>{item[1]}</small>
            </div>{/each}
        {/if}
      </div>
    {:else if Object.hasOwn(glyphs, name) || ['play', 'toggle', 'pause'].includes(name)}
      <div class="field-controls">{@render action(section)}</div>
    {/if}
    {#if caption && tile.labelPosition !== 'above'}<span class="field-caption">{caption}</span>{/if}
  </div>
</div>
