import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SurfaceMode } from './surface';
import { storageName } from '@ssccsorg/skene-frame/lib/persist';

// How the shell surface is filled, which is the pilot's viewing choice rather than the place's declaration.
//
// The place says which media it carries; this says how many of them the room shows and in what shape. It is one answer
// for the cockpit and not one per project, because it is a way of reading a room and the room changes under it: a pilot
// who put the surface into a grid on one project should find the grid when they open the next one, rather than having to
// say it again.
//
// The layout a pilot was reading is kept across an off. Turning the surface off is not a choice of layout, so a media item
// sent to the surface afterwards returns to the grid or the split it came from rather than to a full frame.
//
// The surface opens off. A full picture over the whole sphere is a viewing choice, and a corpus opened to read a room
// should show the room. A stored full from the old default is turned off once by the migration below; a split or grid
// the pilot chose is kept.

interface SurfaceState {
  mode: SurfaceMode;
  /** The last layout the surface was left in, which is never `off`. */
  previous: SurfaceMode;
  setMode: (mode: SurfaceMode) => void;
  /** Turn the surface on where a media item is sent to it, in the layout it was left in. */
  activate: () => void;
}

export const useSurface = create<SurfaceState>()(
  persist(
    (set) => ({
      mode: 'off',
      previous: 'single',
      setMode: (mode) =>
        set((state) => ({
          mode,
          // Turning the surface off is the one change that keeps the layout behind it, because that layout is what a
          // forwarded media item has to come back to.
          previous: mode === 'off' ? (state.mode === 'off' ? state.previous : state.mode) : mode,
        })),
      activate: () => set((state) => (state.mode === 'off' ? { mode: state.previous } : state)),
    }),
    {
      name: storageName('surface'),
      version: 1,
      // `single` was the default until now, so a stored `single` is that default rather than a choice. A split or grid
      // the pilot set is kept; everything else starts off with a full frame behind it for `activate`.
      migrate: (persisted, version) => {
        if (version >= 1) return persisted as Pick<SurfaceState, 'mode' | 'previous'>;
        const held = (persisted ?? {}) as Partial<SurfaceState>;
        return {
          mode: held.mode === 'split' || held.mode === 'grid' ? held.mode : 'off',
          previous: held.previous === 'split' || held.previous === 'grid' ? held.previous : 'single',
        };
      },
      partialize: (state) => ({ mode: state.mode, previous: state.previous }),
    },
  ),
);
