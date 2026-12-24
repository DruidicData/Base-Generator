package blockdump;

import cpw.mods.fml.common.Mod;
import cpw.mods.fml.common.event.FMLPostInitializationEvent;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.TickEvent;
import java.io.*;
import java.lang.reflect.*;
import java.nio.*;
import java.util.*;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;

// Dumps every block variant's name, flags and per-side icons, and the stitched block atlas, once the
// client reaches its main menu (or any first screen). Everything Minecraft is reached by reflection with SRG
// names, so it compiles against Forge's jar alone (build.sh). Writes to $DUMP_DIR (default ./blockdump):
// blocks.jsonl (one line per variant), microblocks.jsonl (every material Forge microblocks accept), sprites.jsonl and sprites.png (each texture at 16 x 16, 64 a row), log.txt,
// and DONE when finished. See README.md, Rebuilding the block list.
@Mod(modid = "blockdump", name = "BlockDump", version = "1.0", acceptableRemoteVersions = "*")
public class BlockDump {
  static PrintWriter log;
  int ticks = 0; boolean done = false;

  @Mod.EventHandler
  public void post(FMLPostInitializationEvent e) throws Exception {
    Object h = Class.forName("cpw.mods.fml.common.FMLCommonHandler").getMethod("instance").invoke(null);
    Object bus = h.getClass().getMethod("bus").invoke(h);
    bus.getClass().getMethod("register", Object.class).invoke(bus, this);
  }

  @SubscribeEvent
  public void tick(TickEvent.ClientTickEvent e) {
    if (done || e.phase != TickEvent.Phase.END) return;
    try {
      Object mc = scall(cls("net.minecraft.client.Minecraft"), null, "func_71410_x");
      Object screen = field(mc, "field_71462_r");
      if (screen == null) { ticks = 0; return; }
      if (ticks == 0) System.out.println("BLOCKDUMP screen " + screen.getClass().getName());
      if (++ticks < 100) return;
      done = true;
      dump(mc);
    } catch (Throwable t) { done = true; t.printStackTrace(); }
  }

  static Class<?> cls(String n) throws Exception { return Class.forName(n); }
  static Method find(Class<?> c, String name, int n) {
    for (Class<?> k = c; k != null; k = k.getSuperclass())
      for (Method m : k.getDeclaredMethods()) if (m.getName().equals(name) && m.getParameterTypes().length == n) { m.setAccessible(true); return m; }
    for (Class<?> i : c.getInterfaces()) { Method m = find(i, name, n); if (m != null) return m; }
    return null;
  }
  static Object scall(Class<?> c, Object o, String name, Object... a) throws Exception {
    Method m = find(c, name, a.length);
    if (m == null) throw new NoSuchMethodException(c.getName() + "." + name);
    return m.invoke(o, a);
  }
  static Object call(Object o, String name, Object... a) throws Exception { return scall(o.getClass(), o, name, a); }
  static Object field(Object o, String name) throws Exception {
    for (Class<?> k = o instanceof Class ? (Class<?>) o : o.getClass(); k != null; k = k.getSuperclass())
      try { Field f = k.getDeclaredField(name); f.setAccessible(true); return f.get(o instanceof Class ? null : o); } catch (NoSuchFieldException x) { }
    throw new NoSuchFieldException(name);
  }
  static String q(String s) {
    if (s == null) return "null";
    StringBuilder b = new StringBuilder("\"");
    for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 32) b.append(' '); else b.append(c); }
    return b.append('"').toString();
  }
  static Object safe(Callable c) { try { return c.call(); } catch (Throwable t) { return null; } }
  interface Callable { Object call() throws Throwable; }

  // The materials microblocks can be cut from: only blocks on Forge Multipart's list work. Returns how many.
  static int dumpMicroblocks(String dir) throws Exception {
    Class<?> reg = cls("codechicken.microblock.MicroMaterialRegistry");
    Method nameOf = reg.getMethod("materialName", int.class), get = reg.getMethod("getMaterial", int.class);
    int n = (Integer) reg.getMethod("materialCount").invoke(null);
    try (PrintWriter out = new PrintWriter(new OutputStreamWriter(new FileOutputStream(dir + "/microblocks.jsonl"), "UTF-8"))) {
      for (int i = 0; i < n; i++) {
        final Object m = get.invoke(null, i);
        out.println("{\"name\":" + q((String) nameOf.invoke(null, i)) + ",\"label\":" + q((String) safe(() -> call(m, "getLocalizedName")))
          + ",\"light\":" + safe(() -> call(m, "getLightValue")) + ",\"transparent\":" + safe(() -> call(m, "isTransparent")) + "}");
      }
    }
    return n;
  }

  void dump(Object mc) throws Exception {
    String dir = System.getenv().getOrDefault("DUMP_DIR", "blockdump");
    new File(dir).mkdirs();
    log = new PrintWriter(new FileWriter(dir + "/log.txt"));
    // first, as it needs no graphics: reading the atlas below crashes the game under Angelica's Vulkan renderer
    int nm = -1;
    try { nm = dumpMicroblocks(dir); } catch (Throwable t) { log.println("microblocks: " + t); }
    log.flush();
    Class<?> blockC = cls("net.minecraft.block.Block"), itemC = cls("net.minecraft.item.Item"), stackC = cls("net.minecraft.item.ItemStack");
    Object reg = field(blockC, "field_149771_c");
    // the atlas: pixels of the stitched block textures
    Object tm = call(mc, "func_110434_K");
    Object loc = field(cls("net.minecraft.client.renderer.texture.TextureMap"), "field_110575_b");
    call(tm, "func_110577_a", loc);
    Class<?> gl = cls("org.lwjgl.opengl.GL11");
    int w = (Integer) gl.getMethod("glGetTexLevelParameteri", int.class, int.class, int.class).invoke(null, 0x0DE1, 0, 0x1000);
    int hgt = (Integer) gl.getMethod("glGetTexLevelParameteri", int.class, int.class, int.class).invoke(null, 0x0DE1, 0, 0x1001);
    ByteBuffer buf = ByteBuffer.allocateDirect(w * hgt * 4).order(ByteOrder.nativeOrder());
    gl.getMethod("glGetTexImage", int.class, int.class, int.class, int.class, ByteBuffer.class).invoke(null, 0x0DE1, 0, 0x80E1, 0x1401, buf);
    IntBuffer ib = buf.asIntBuffer();
    log.println("atlas " + w + "x" + hgt);
    Map<String, int[]> sprites = new LinkedHashMap<>();
    PrintWriter out = new PrintWriter(new OutputStreamWriter(new FileOutputStream(dir + "/blocks.jsonl"), "UTF-8"));
    int nb = 0, nv = 0;
    for (Object b : (Iterable<?>) reg) {
      nb++;
      final Object blk = b;
      String name = (String) safe(() -> call(reg, "func_148750_c", blk));
      try {
        Object mat = safe(() -> call(blk, "func_149688_o"));
        Object opaque = safe(() -> call(blk, "func_149662_c"));
        Object normal = safe(() -> call(blk, "func_149686_d"));
        Object rtype = safe(() -> call(blk, "func_149645_b"));
        Object pass = safe(() -> call(blk, "func_149701_w"));
        Object light = safe(() -> call(blk, "func_149750_m"));
        Object matOpaque = mat == null ? null : safe(() -> call(mat, "func_76218_k"));
        Object liquid = mat == null ? null : safe(() -> call(mat, "func_76224_d"));
        safe(() -> call(blk, "func_149683_g"));
        double[] bb = new double[6]; String[] bn = {"func_149704_x", "func_149665_z", "func_149706_B", "func_149753_y", "func_149669_A", "func_149693_C"};
        for (int i = 0; i < 6; i++) { final int k = i; Object v = safe(() -> call(blk, bn[k])); bb[i] = v == null ? -1 : ((Number) v).doubleValue(); }
        // the variants: from the creative list, else meta 0
        List<Object> subs = new ArrayList<>();
        Object item = safe(() -> scall(itemC, null, "func_150898_a", blk));
        if (item != null) {
          Object tab = safe(() -> call(blk, "func_149708_J"));
          List<Object> l = new ArrayList<>();
          try { call(blk, "func_149666_a", item, tab, l); } catch (Throwable t) { log.println("subs " + name + ": " + t); }
          subs.addAll(l);
        }
        List<Object[]> metas = new ArrayList<>();          // {meta, label}
        Set<Integer> seen = new HashSet<>();
        for (Object st : subs) {
          if (st == null) continue;
          Object dmg = safe(() -> call(st, "func_77960_j"));
          if (dmg == null) continue;
          Object it = safe(() -> field(st, "field_151002_e"));
          Object meta = it == null ? dmg : safe(() -> call(it, "func_77647_b", dmg));
          int m = meta == null ? (Integer) dmg : (Integer) meta;
          if (m < 0 || m > 15 || !seen.add(m)) continue;
          metas.add(new Object[]{m, safe(() -> call(st, "func_82833_r")), dmg});
        }
        boolean listed = !metas.isEmpty();
        if (metas.isEmpty()) metas.add(new Object[]{0, null, null});
        for (Object[] mm : metas) {
          int m = (Integer) mm[0];
          StringBuilder s = new StringBuilder();
          s.append("{\"id\":").append(q(name)).append(",\"meta\":").append(m).append(",\"label\":").append(q((String) mm[1]))
            .append(",\"listed\":").append(listed).append(",\"cls\":").append(q(blk.getClass().getName()))
            .append(",\"opaque\":").append(opaque).append(",\"normal\":").append(normal).append(",\"render\":").append(rtype)
            .append(",\"pass\":").append(pass).append(",\"light\":").append(light).append(",\"matOpaque\":").append(matOpaque)
            .append(",\"liquid\":").append(liquid);
          Object te = safe(() -> blk.getClass().getMethod("hasTileEntity", int.class).invoke(blk, m));
          Object tint = safe(() -> call(blk, "func_149741_i", m));
          Object lm = safe(() -> blk.getClass().getMethod("getLightValue").invoke(blk));
          s.append(",\"te\":").append(te).append(",\"tint\":").append(tint);
          s.append(",\"bounds\":[");
          for (int i = 0; i < 6; i++) s.append(i > 0 ? "," : "").append(bb[i]);
          s.append("],\"icons\":[");
          for (int side = 0; side < 6; side++) {
            final int sd = side;
            Object ic = safe(() -> call(blk, "func_149691_a", sd, m));
            String in = ic == null ? null : (String) safe(() -> call(ic, "func_94215_i"));
            if (ic != null && in != null && !sprites.containsKey(in)) {
              Object x = safe(() -> call(ic, "func_130010_a")), y = safe(() -> call(ic, "func_110967_i"));
              Object iw = safe(() -> call(ic, "func_94211_a")), ih = safe(() -> call(ic, "func_94216_b"));
              if (x != null && y != null && iw != null && ih != null) sprites.put(in, new int[]{(Integer) x, (Integer) y, (Integer) iw, (Integer) ih});
            }
            s.append(side > 0 ? "," : "").append(q(in));
          }
          s.append("]}");
          out.println(s); nv++;
        }
      } catch (Throwable t) { log.println("block " + name + ": " + t); }
    }
    out.close();
    // the sprites, each cropped from the atlas (first frame), packed 64 to a row at 16 x 16
    List<String> names = new ArrayList<>(sprites.keySet());
    int rows = (names.size() + 63) / 64;
    BufferedImage img = new BufferedImage(64 * 16, rows * 16, BufferedImage.TYPE_INT_ARGB);
    PrintWriter sp = new PrintWriter(new OutputStreamWriter(new FileOutputStream(dir + "/sprites.jsonl"), "UTF-8"));
    for (int i = 0; i < names.size(); i++) {
      int[] r = sprites.get(names.get(i));
      int ox = (i % 64) * 16, oy = (i / 64) * 16;
      // sample the sprite down (or up) to 16 x 16, nearest pixel
      for (int py = 0; py < 16; py++) for (int px = 0; px < 16; px++) {
        int sx = r[0] + px * r[2] / 16, sy = r[1] + py * r[3] / 16;
        if (sx < 0 || sy < 0 || sx >= w || sy >= hgt) continue;
        int bgra = ib.get(sy * w + sx);
        // BGRA bytes read as a native (little-endian) int give ARGB
        img.setRGB(ox + px, oy + py, bgra);
      }
      sp.println("{\"name\":" + q(names.get(i)) + ",\"i\":" + i + ",\"rect\":[" + r[0] + "," + r[1] + "," + r[2] + "," + r[3] + "]}");
    }
    sp.close();
    ImageIO.write(img, "png", new File(dir + "/sprites.png"));
    log.println("blocks " + nb + " variants " + nv + " sprites " + names.size() + " microblock materials " + nm);
    log.close();
    new File(dir + "/DONE").createNewFile();
  }
}
