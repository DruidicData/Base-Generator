package recipedump;

import cpw.mods.fml.common.Mod;
import cpw.mods.fml.common.event.FMLPostInitializationEvent;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.TickEvent;
import java.io.*;
import java.lang.reflect.*;
import java.util.*;
import java.util.zip.GZIPOutputStream;

// Dumps what the planner needs to work out when each block can first be made: every recipe NEI shows
// (with the machines that run it), every GregTech machine recipe with its voltage and heat, GregTech's ore
// veins and the dimensions they generate in, Chisel's groups, the heat of each heating coil level, and the
// fluid containers. Runs once the client reaches its first screen; everything is reached by reflection,
// so it compiles against Forge's jar alone (build.sh). Writes to $DUMP_DIR (default ./recipedump):
//   recipes.jsonl.gz  {"src":"nei","hi":handler index,"in":[[alternatives]...],"out":[...]} and
//                     {"src":"gt","map":name,"eut":n,"heat":n,"in":[[...]],"fin":[fluids],"out":[...],"fout":[...]}
//   machines.jsonl    {"hi":index,"h":handler id,"cls","name":..,"map":gt map or null,"cat":[machines]}
//   ores.jsonl        {"vein":name,"dims":[...],"ores":[ore blocks]}
//   chisel.jsonl      {"group":name,"ore":ore dictionary name,"items":[...],"oreItems":[items under that name]}
//   coils.jsonl       {"level":"LV","heat":1801}
//   fluids.jsonl      {"fluid":name,"filled":item,"empty":item}
//   oredict.jsonl.gz  {"name":ore dictionary name,"items":[...]}
//   names.jsonl.gz    {"item":item,"label":display name} for every item above
//   log.txt, DONE
// Items are "modid:name:damage" ("*" for any damage); fluids "fluid:name". See README.md, Block tiers.
@Mod(modid = "recipedump", name = "RecipeDump", version = "1.0", acceptableRemoteVersions = "*")
public class RecipeDump {
  static PrintWriter log;
  static Object itemReg;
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
      if (++ticks < 100) return;
      done = true;
      dump();
    } catch (Throwable t) { done = true; t.printStackTrace(); if (log != null) { t.printStackTrace(log); log.flush(); } }
  }

  // ---------------------------------------------------------------- reflection helpers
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
  interface Callable { Object call() throws Throwable; }
  static Object safe(Callable c) { try { return c.call(); } catch (Throwable t) { return null; } }

  static final Map<String, String> labels = new HashMap<>();   // every item stack seen -> its display name

  // an ItemStack as "modid:name:damage" (and its name into labels)
  static String stack(Object st) {
    if (st == null) return null;
    try {
      Object item = call(st, "func_77973_b");
      if (item == null) return null;
      String name = (String) call(itemReg, "func_148750_c", item);
      int dmg = (Integer) field(st, "field_77991_e");
      String key = name + ":" + (dmg == 32767 ? "*" : String.valueOf(dmg));
      if (dmg != 32767 && !labels.containsKey(key)) { Object l = safe(() -> call(st, "func_82833_r")); labels.put(key, l == null ? "" : String.valueOf(l)); }
      return key;
    } catch (Throwable t) { return null; }
  }
  static String fluid(Object fs) {
    if (fs == null) return null;
    try { Object f = call(fs, "getFluid"); return f == null ? null : "fluid:" + call(f, "getName"); } catch (Throwable t) { return null; }
  }
  // a JSON list of strings
  static String list(Collection<String> l) {
    StringBuilder b = new StringBuilder("[");
    for (String s : l) { if (s == null) continue; if (b.length() > 1) b.append(','); b.append(q(s)); }
    return b.append(']').toString();
  }
  // the alternatives of a NEI PositionedStack
  static List<String> alts(Object ps) {
    List<String> out = new ArrayList<>();
    try {
      Object[] items = (Object[]) field(ps, "items");
      if (items != null) for (Object st : items) { String s = stack(st); if (s != null && !out.contains(s)) out.add(s); }
      if (out.isEmpty()) { String s = stack(field(ps, "item")); if (s != null) out.add(s); }
    } catch (Throwable t) { }
    return out;
  }

  static PrintWriter gz(String path) throws IOException {
    return new PrintWriter(new OutputStreamWriter(new GZIPOutputStream(new FileOutputStream(path), 1 << 16), "UTF-8"));
  }
  static PrintWriter txt(String path) throws IOException {
    return new PrintWriter(new OutputStreamWriter(new FileOutputStream(path), "UTF-8"));
  }

  // ---------------------------------------------------------------- the dump
  void dump() throws Exception {
    String dir = System.getenv().getOrDefault("DUMP_DIR", "recipedump");
    new File(dir).mkdirs();
    log = new PrintWriter(new FileWriter(dir + "/log.txt"), true);
    itemReg = field(cls("net.minecraft.item.Item"), "field_150901_e");
    long t0 = System.currentTimeMillis();
    PrintWriter rec = gz(dir + "/recipes.jsonl.gz");
    try { gregtech(rec, dir); } catch (Throwable t) { log.println("gregtech: " + t); t.printStackTrace(log); }
    try { nei(rec, dir); } catch (Throwable t) { log.println("nei: " + t); t.printStackTrace(log); }
    rec.close();
    try { ores(dir); } catch (Throwable t) { log.println("ores: " + t); t.printStackTrace(log); }
    try { chisel(dir); } catch (Throwable t) { log.println("chisel: " + t); t.printStackTrace(log); }
    try { coils(dir); } catch (Throwable t) { log.println("coils: " + t); t.printStackTrace(log); }
    try { fluids(dir); } catch (Throwable t) { log.println("fluids: " + t); t.printStackTrace(log); }
    try { oredict(dir); } catch (Throwable t) { log.println("oredict: " + t); t.printStackTrace(log); }
    try { PrintWriter nm = gz(dir + "/names.jsonl.gz"); for (Map.Entry<String, String> e : labels.entrySet()) nm.println("{\"item\":" + q(e.getKey()) + ",\"label\":" + q(e.getValue()) + "}"); nm.close(); } catch (Throwable t) { log.println("names: " + t); }
    log.println("done in " + (System.currentTimeMillis() - t0) / 1000 + " s");
    log.close();
    new File(dir + "/DONE").createNewFile();
    System.out.println("RECIPEDUMP done");
  }

  // every recipe of every GregTech recipe map, with its voltage (EU/t) and special value (heat for blast furnaces)
  void gregtech(PrintWriter rec, String dir) throws Exception {
    Map<?, ?> maps = (Map<?, ?>) field(cls("gregtech.api.recipe.RecipeMap"), "ALL_RECIPE_MAPS");
    int n = 0;
    for (Map.Entry<?, ?> me : maps.entrySet()) {
      String name = String.valueOf(me.getKey());
      Collection<?> all = (Collection<?>) call(me.getValue(), "getAllRecipes");
      int k = 0;
      for (Object r : all) {
        try {
          if (Boolean.TRUE.equals(field(r, "mFakeRecipe")) && !name.contains("ore")) { }
          if (!Boolean.TRUE.equals(field(r, "mEnabled"))) continue;
          StringBuilder b = new StringBuilder("{\"src\":\"gt\",\"map\":").append(q(name));
          b.append(",\"eut\":").append(field(r, "mEUt")).append(",\"heat\":").append(field(r, "mSpecialValue"));
          if (Boolean.TRUE.equals(field(r, "mFakeRecipe"))) b.append(",\"fake\":true");
          b.append(",\"in\":[");
          Object[] ins = (Object[]) field(r, "mInputs");
          boolean first = true;
          if (ins != null) for (Object st : ins) { String s = stack(st); if (s == null) continue; int size = (Integer) field(st, "field_77994_a"); if (size == 0) continue; /* not consumed */ if (!first) b.append(','); first = false; b.append(list(Collections.singletonList(s))); }
          b.append("],\"fin\":");
          List<String> f = new ArrayList<>(); Object[] fi = (Object[]) field(r, "mFluidInputs"); if (fi != null) for (Object x : fi) f.add(fluid(x));
          b.append(list(f)).append(",\"out\":");
          List<String> o = new ArrayList<>(); Object[] outs = (Object[]) field(r, "mOutputs"); if (outs != null) for (Object x : outs) o.add(stack(x));
          b.append(list(o)).append(",\"fout\":");
          List<String> fo = new ArrayList<>(); Object[] fl = (Object[]) field(r, "mFluidOutputs"); if (fl != null) for (Object x : fl) fo.add(fluid(x));
          b.append(list(fo)).append('}');
          rec.println(b); k++;
        } catch (Throwable t) { }
      }
      n += k;
      log.println("gt map " + name + ": " + k);
    }
    log.println("gt recipes: " + n);
  }

  // every recipe of every NEI handler: each handler is asked for all its recipes the way its "show all
  // recipes" button does, with its own overlay id. GregTech's own handlers are left out (their recipes
  // come from the maps above) but their machines are kept.
  void nei(PrintWriter rec, String dir) throws Exception {
    Class<?> conf = cls("codechicken.nei.NEIClientConfig");
    if (!(Boolean) scall(conf, null, "isLoaded")) { log.println("booting NEI"); scall(conf, null, "bootNEI"); }
    for (int i = 0; i < 600 && !(Boolean) scall(conf, null, "isLoaded"); i++) Thread.sleep(500);
    List<?> handlers = (List<?>) field(cls("codechicken.nei.recipe.GuiCraftingRecipe"), "craftinghandlers");
    for (int i = 0; i < 600 && handlers.isEmpty(); i++) { Thread.sleep(500); }
    log.println("nei handlers: " + handlers.size());
    Class<?> gtH = safe(() -> cls("gregtech.nei.GTNEIDefaultHandler")) instanceof Class ? cls("gregtech.nei.GTNEIDefaultHandler") : null;
    Class<?> catC = cls("codechicken.nei.recipe.RecipeCatalysts"), irh = cls("codechicken.nei.recipe.IRecipeHandler");
    Method getCat = catC.getMethod("getRecipeCatalysts", irh);
    PrintWriter mach = txt(dir + "/machines.jsonl");
    int total = 0, hi = -1;
    for (Object h : handlers) {
      hi++;
      String id = String.valueOf(safe(() -> call(h, "getHandlerId")));
      String ov = (String) safe(() -> call(h, "getOverlayIdentifier"));
      String name = String.valueOf(safe(() -> call(h, "getRecipeName")));
      String map = null;
      if (gtH != null && gtH.isInstance(h)) { Object rm = safe(() -> field(h, "recipeMap")); map = rm == null ? null : (String) safe(() -> field(rm, "unlocalizedName")); }
      List<String> cats = new ArrayList<>();
      try { for (Object ps : (List<?>) getCat.invoke(null, h)) cats.addAll(alts(ps)); } catch (Throwable t) { }
      mach.println("{\"hi\":" + hi + ",\"h\":" + q(id) + ",\"cls\":" + q(h.getClass().getName()) + ",\"name\":" + q(name) + ",\"ov\":" + q(ov) + ",\"map\":" + q(map) + ",\"cat\":" + list(cats) + "}");
      if (map != null || (gtH != null && gtH.isInstance(h))) continue;
      int k = 0;
      Set<String> seen = new HashSet<>();
      for (String query : new String[]{ov, id}) {
        if (query == null) continue;
        Object loaded;
        try { loaded = call(h, "getRecipeHandler", query, new Object[0]); } catch (Throwable t) { log.println("handler " + id + " " + query + ": " + t); continue; }
        if (loaded == null) continue;
        int n = (Integer) call(loaded, "numRecipes");
        for (int r = 0; r < n; r++) {
          try {
            final int rr = r;
            StringBuilder b = new StringBuilder("{\"src\":\"nei\",\"hi\":").append(hi).append(",\"in\":[");
            boolean first = true;
            List<?> ing = (List<?>) call(loaded, "getIngredientStacks", rr);
            if (ing != null) for (Object ps : ing) { List<String> a = alts(ps); if (a.isEmpty()) continue; if (!first) b.append(','); first = false; b.append(list(a)); }
            b.append("],\"out\":");
            List<String> outs = new ArrayList<>();
            List<?> rs = (List<?>) safe(() -> call(loaded, "getResultStacks", rr));
            if (rs != null) for (Object ps : rs) outs.addAll(alts(ps));
            if (outs.isEmpty()) { Object ps = safe(() -> call(loaded, "getResultStack", rr)); if (ps != null) outs.addAll(alts(ps)); }
            if (outs.isEmpty()) continue;
            b.append(list(outs)).append('}');
            if (seen.add(b.toString())) { rec.println(b); k++; }
          } catch (Throwable t) { }
        }
        if (k > 0) break;
      }
      total += k;
      log.println("nei " + id + " (" + name + "): " + k);
    }
    mach.close();
    log.println("nei recipes: " + total);
  }

  // GregTech's ore veins: the dimensions each can generate in and the ore blocks of its four materials
  void ores(String dir) throws Exception {
    PrintWriter out = txt(dir + "/ores.jsonl");
    Class<?> mixes = cls("gregtech.api.enums.OreMixes");
    Method variants = null;
    for (Method m : mixes.getMethods()) if (m.getName().equals("getOreVariants")) variants = m;
    List<?> layers = (List<?>) field(cls("gregtech.common.WorldgenGTOreLayer"), "sList");
    for (Object l : layers) {
      Set<?> dims = (Set<?>) call(l, "getAllowedDimensions");
      List<String> ores = new ArrayList<>(), mats = new ArrayList<>();
      for (String f : new String[]{"mPrimary", "mSecondary", "mBetween", "mSporadic"}) {
        Object mat = safe(() -> field(l, f));
        if (mat == null) continue;
        mats.add(String.valueOf(safe(() -> call(mat, "getLocalizedName"))));
        try { for (Object st : (Object[]) variants.invoke(null, mat, 1)) ores.add(stack(st)); } catch (Throwable t) { log.println("variants: " + t); }
      }
      List<String> ds = new ArrayList<>(); for (Object d : dims) ds.add(String.valueOf(d));
      out.println("{\"vein\":" + q(String.valueOf(call(l, "getName"))) + ",\"dims\":" + list(ds) + ",\"mats\":" + list(mats) + ",\"ores\":" + list(ores) + "}");
    }
    out.close();
    log.println("ore veins: " + layers.size());
  }

  // Chisel's groups: any block of a group can be chiseled into any other
  // every ore dictionary name and its items (a GregTech recipe that asks for one item of a name takes any)
  void oredict(String dir) throws Exception {
    Class<?> od = cls("net.minecraftforge.oredict.OreDictionary");
    Method get = od.getMethod("getOres", String.class);
    PrintWriter out = gz(dir + "/oredict.jsonl.gz");
    int n = 0;
    for (String name : (String[]) od.getMethod("getOreNames").invoke(null)) {
      List<String> items = new ArrayList<>();
      for (Object st : (List<?>) get.invoke(null, name)) { String s = stack(st); if (s != null) items.add(s); }
      if (items.isEmpty()) continue;
      out.println("{\"name\":" + q(name) + ",\"items\":" + list(items) + "}");
      n++;
    }
    out.close();
    log.println("ore dictionary names: " + n);
  }

  void chisel(String dir) throws Exception {
    PrintWriter out = txt(dir + "/chisel.jsonl");
    Object reg = scall(cls("com.cricketcraft.chisel.api.carving.CarvingUtils"), null, "getChiselRegistry");
    int n = 0;
    for (Object g : (Iterable<?>) call(reg, "getSortedGroupNames")) {
      Object grp = call(reg, "getGroup", g);
      if (grp == null) continue;
      List<String> items = new ArrayList<>();
      for (Object v : (Iterable<?>) call(grp, "getVariations")) {
        Object st = safe(() -> call(v, "getStack"));
        String s = st != null ? stack(st) : null;
        if (s == null) {
          Object blk = safe(() -> call(v, "getBlock"));
          Object meta = safe(() -> call(v, "getItemMeta"));
          if (meta == null) meta = safe(() -> call(v, "getBlockMeta"));
          Object item = blk == null ? null : safe(() -> scall(cls("net.minecraft.item.Item"), null, "func_150898_a", blk));
          if (item != null) s = call(itemReg, "func_148750_c", item) + ":" + meta;
        }
        if (s != null) items.add(s);
      }
      // a group named after an ore dictionary entry also takes every item under that name
      List<String> ores = new ArrayList<>();
      Object ore = safe(() -> call(grp, "getOreName"));
      if (ore != null) {
        Object l = safe(() -> cls("net.minecraftforge.oredict.OreDictionary").getMethod("getOres", String.class).invoke(null, ore));
        if (l != null) for (Object st : (List<?>) l) { String s = stack(st); if (s != null) ores.add(s); }
      }
      out.println("{\"group\":" + q(String.valueOf(g)) + ",\"ore\":" + q((String) ore) + ",\"items\":" + list(items) + ",\"oreItems\":" + list(ores) + "}");
      n++;
    }
    out.close();
    log.println("chisel groups: " + n);
  }

  void coils(String dir) throws Exception {
    PrintWriter out = txt(dir + "/coils.jsonl");
    for (Object lv : (Object[]) scall(cls("gregtech.api.enums.HeatingCoilLevel"), null, "values"))
      out.println("{\"level\":" + q(String.valueOf(lv)) + ",\"heat\":" + call(lv, "getHeat") + "}");
    out.close();
  }

  void fluids(String dir) throws Exception {
    PrintWriter out = txt(dir + "/fluids.jsonl");
    Object[] data = (Object[]) scall(cls("net.minecraftforge.fluids.FluidContainerRegistry"), null, "getRegisteredFluidContainerData");
    for (Object d : data)
      out.println("{\"fluid\":" + q(fluid(field(d, "fluid"))) + ",\"filled\":" + q(stack(field(d, "filledContainer"))) + ",\"empty\":" + q(stack(field(d, "emptyContainer"))) + "}");
    out.close();
    log.println("fluid containers: " + data.length);
  }
}
