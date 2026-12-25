// A small front for a libretro core: the least it takes to put an old console on the den's television. The page only sees the tv_* functions.
// GPL-2.0-or-later, like the cores it is linked with. See build.sh.
#include <stdarg.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <emscripten.h>
#include "libretro.h"

#define MAXW 1024
#define MAXH 576
#define WAVE 32768
static uint32_t pic[MAXW * MAXH];
static int16_t wave[WAVE * 2];
static int wide, tall, heard, buttons, sticks[4], format = RETRO_PIXEL_FORMAT_0RGB1555, fresh;
static struct retro_system_av_info av;
static char *names[256], *values[256];
static int settings;
static retro_audio_buffer_status_callback_t behind; // told when it should leave a picture out, to catch up
static struct retro_disk_control_callback discs;

EMSCRIPTEN_KEEPALIVE void tv_set(const char *k, const char *v) { if (settings < 256) { names[settings] = strdup(k); values[settings++] = strdup(v); } }

static void say(enum retro_log_level level, const char *f, ...) { if (level < RETRO_LOG_WARN) return; va_list a; va_start(a, f); vfprintf(stderr, f, a); va_end(a); }

static bool environment(unsigned cmd, void *data) {
  switch (cmd) {
    case RETRO_ENVIRONMENT_GET_CAN_DUPE: *(bool *)data = true; return true;
    case RETRO_ENVIRONMENT_SET_PIXEL_FORMAT: format = *(const enum retro_pixel_format *)data; return true;
    case RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY: case RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY: *(const char **)data = "/tv"; return true;
    case RETRO_ENVIRONMENT_GET_LOG_INTERFACE: ((struct retro_log_callback *)data)->log = say; return true;
    case RETRO_ENVIRONMENT_GET_VARIABLE: { struct retro_variable *v = data; for (int i = 0; i < settings; i++) if (!strcmp(names[i], v->key)) { v->value = values[i]; return true; } v->value = NULL; return false; }
    case RETRO_ENVIRONMENT_SET_VARIABLES: // "What it is; first|second|third". The first is what the core would have, for all the page hasn't set
      for (const struct retro_variable *v = data; v && v->key; v++) { bool known = false; for (int i = 0; i < settings; i++) if (!strcmp(names[i], v->key)) known = true; const char *from = v->value ? strstr(v->value, "; ") : NULL; if (known || !from) continue; char *mine = strdup(from + 2), *bar = strchr(mine, '|'); if (bar) *bar = 0; tv_set(v->key, mine); free(mine); }
      return true;
    case RETRO_ENVIRONMENT_GET_VARIABLE_UPDATE: *(bool *)data = false; return true;
    case RETRO_ENVIRONMENT_SET_SYSTEM_AV_INFO: av = *(const struct retro_system_av_info *)data; return true;
    case RETRO_ENVIRONMENT_SET_GEOMETRY: av.geometry = *(const struct retro_game_geometry *)data; return true;
    case RETRO_ENVIRONMENT_GET_INPUT_BITMASKS: return true;
    case RETRO_ENVIRONMENT_SET_AUDIO_BUFFER_STATUS_CALLBACK: behind = data ? ((const struct retro_audio_buffer_status_callback *)data)->callback : NULL; return true;
    case RETRO_ENVIRONMENT_SET_DISK_CONTROL_INTERFACE: discs = *(const struct retro_disk_control_callback *)data; return true;
    default: return false;
  }
}

static void video(const void *data, unsigned w, unsigned h, size_t pitch) {
  if (!data) return; if (w > MAXW) w = MAXW; if (h > MAXH) h = MAXH; wide = w; tall = h; fresh = 1;
  for (unsigned y = 0; y < h; y++) {
    const uint8_t *row = (const uint8_t *)data + y * pitch; uint32_t *to = pic + y * w;
    if (format == RETRO_PIXEL_FORMAT_XRGB8888) { const uint32_t *p = (const uint32_t *)row; for (unsigned x = 0; x < w; x++) { uint32_t c = p[x]; to[x] = 0xff000000u | (c & 0xff00) | (c >> 16 & 0xff) | (c & 0xff) << 16; } }
    else if (format == RETRO_PIXEL_FORMAT_RGB565) { const uint16_t *p = (const uint16_t *)row; for (unsigned x = 0; x < w; x++) { uint32_t c = p[x], r = c >> 11, g = c >> 5 & 63, b = c & 31; to[x] = 0xff000000u | (b << 3 | b >> 2) << 16 | (g << 2 | g >> 4) << 8 | (r << 3 | r >> 2); } }
    else { const uint16_t *p = (const uint16_t *)row; for (unsigned x = 0; x < w; x++) { uint32_t c = p[x], r = c >> 10 & 31, g = c >> 5 & 31, b = c & 31; to[x] = 0xff000000u | (b << 3 | b >> 2) << 16 | (g << 3 | g >> 2) << 8 | (r << 3 | r >> 2); } }
  }
}
static size_t batch(const int16_t *d, size_t n) { size_t room = WAVE - heard, k = n < room ? n : room; memcpy(wave + heard * 2, d, k * 4); heard += k; return n; }
static void sample(int16_t l, int16_t r) { int16_t d[2] = { l, r }; batch(d, 1); }
static void poll(void) {}
static int16_t input(unsigned port, unsigned device, unsigned index, unsigned id) {
  if (port) return 0; device &= RETRO_DEVICE_MASK;
  if (device == RETRO_DEVICE_JOYPAD) return id == RETRO_DEVICE_ID_JOYPAD_MASK ? buttons : buttons >> id & 1;
  if (device == RETRO_DEVICE_ANALOG && index < 2 && id < 2) return sticks[index * 2 + id]; return 0;
}

// path: the game, already where the core can read it. device: which controller is plugged in, 0 for the usual one
EMSCRIPTEN_KEEPALIVE int tv_load(const char *path, int device) {
  struct retro_system_info info = { 0 }; struct retro_game_info game = { path, NULL, 0, NULL };
  retro_set_environment(environment); retro_set_video_refresh(video); retro_set_audio_sample(sample); retro_set_audio_sample_batch(batch); retro_set_input_poll(poll); retro_set_input_state(input); retro_init(); retro_get_system_info(&info);
  if (!info.need_fullpath) { FILE *f = fopen(path, "rb"); if (!f) return 0; fseek(f, 0, SEEK_END); game.size = ftell(f); rewind(f); void *d = malloc(game.size); fread(d, 1, game.size, f); fclose(f); game.data = d; }
  if (!retro_load_game(&game)) return 0; retro_get_system_av_info(&av); if (device) retro_set_controller_port_device(0, device); return 1;
}
EMSCRIPTEN_KEEPALIVE void tv_pad(int b, int lx, int ly, int rx, int ry) { buttons = b; sticks[0] = lx; sticks[1] = ly; sticks[2] = rx; sticks[3] = ry; }
EMSCRIPTEN_KEEPALIVE void tv_run(int late) { if (behind) behind(true, late ? 0 : 60, late); retro_run(); } // late: there is another frame due after this one, so nobody will see it
// A game on several discs: the lid opens, the disc is changed, and a moment later the lid is shut
EMSCRIPTEN_KEEPALIVE int tv_discs(void) { return discs.get_num_images ? discs.get_num_images() : 1; }
EMSCRIPTEN_KEEPALIVE int tv_disc(void) { return discs.get_image_index ? discs.get_image_index() : 0; }
EMSCRIPTEN_KEEPALIVE void tv_open(int disc) { if (discs.set_eject_state) { discs.set_eject_state(true); discs.set_image_index(disc); } }
EMSCRIPTEN_KEEPALIVE void tv_shut(void) { if (discs.set_eject_state) discs.set_eject_state(false); }
EMSCRIPTEN_KEEPALIVE int tv_fresh(void) { int f = fresh; fresh = 0; return f; }
EMSCRIPTEN_KEEPALIVE uint32_t *tv_pic(void) { return pic; }
EMSCRIPTEN_KEEPALIVE int tv_wide(void) { return wide; }
EMSCRIPTEN_KEEPALIVE int tv_tall(void) { return tall; }
EMSCRIPTEN_KEEPALIVE int16_t *tv_wave(void) { return wave; }
EMSCRIPTEN_KEEPALIVE int tv_heard(void) { int n = heard; heard = 0; return n; }
EMSCRIPTEN_KEEPALIVE double tv_fps(void) { return av.timing.fps; }
EMSCRIPTEN_KEEPALIVE double tv_rate(void) { return av.timing.sample_rate; }
// What the game saved. what: 0 for its own memory or memory card, 1 for the clock some cartridges have
EMSCRIPTEN_KEEPALIVE void *tv_kept(int what) { return retro_get_memory_data(what ? RETRO_MEMORY_RTC : RETRO_MEMORY_SAVE_RAM); }
EMSCRIPTEN_KEEPALIVE int tv_keptSize(int what) { return retro_get_memory_size(what ? RETRO_MEMORY_RTC : RETRO_MEMORY_SAVE_RAM); }
