package structdump;

import cpw.mods.fml.common.Mod;
import cpw.mods.fml.common.event.FMLPostInitializationEvent;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.TickEvent;
import java.io.*;
import java.lang.reflect.*;
import java.lang.invoke.*;
import java.util.*;

// Measures every multiblock in the pack: on a server, places each GregTech-family controller that StructureLib
// can build (IConstructable), builds it with the blueprint at the smallest size (trigger of 1) and at its
// largest (trigger of 64), and records the box the blocks fill. Use a throwaway flat world. Everything is
// reached by reflection with SRG names, so it compiles against Forge's jar alone (build.sh).
// Writes $DUMP_DIR (default ./structdump)/multiblocks.jsonl:
//   {"id":n,"name":..,"cls":..,"min":[x,y,z,blocks,clipped],"max":[...]}   (clipped 1: it reached the edge of the box scanned)
// and log.txt, DONE.
@Mod(modid = "structdump", name = "StructDump", version = "1.0", acceptableRemoteVersions = "*")
public class StructDump {
  static PrintWriter log;
  int ticks = 0; boolean done = false;
  static final int X = 0, Y = 120, Z = 0, R = 72, DOWN = 90, UP = 120;

  @Mod.EventHandler
  public void post(FMLPostInitializationEvent e) throws Exception {
    Object h = Class.forName("cpw.mods.fml.common.FMLCommonHandler").getMethod("instance").invoke(null);
    Object bus = h.getClass().getMethod("bus").invoke(h);
    bus.getClass().getMethod("register", Object.class).invoke(bus, this);
  }

  @SubscribeEvent
  public void tick(TickEvent.ServerTickEvent e) {
    if (done || e.phase != TickEvent.Phase.END) return;
    if (++ticks < 200) return;
    done = true;
    try { dump(); } catch (Throwable t) { t.printStackTrace(); if (log != null) { t.printStackTrace(log); log.flush(); } }
    try { if (System.getenv("DUMP_STOP") != null) call(scall(cls("net.minecraft.server.MinecraftServer"), null, "func_71276_C"), "func_71263_m"); } catch (Throwable t) { }
  }

  Object world, air, machines;
  // GregTech's machine classes are reached through method handles on their interfaces: listing a machine
  // class's methods by reflection fails on a server where a signature names a client-only class
  MethodHandle baseType, localName, stackForm, initial, metaOf, construct, tooltip, structInfo;
  Class<?> TIP;
  boolean traced = false;
  MethodHandle setBlock, getBlock, getTE;

  void dump() throws Throwable {
    File dir = new File(System.getenv().getOrDefault("DUMP_DIR", "structdump")); dir.mkdirs();
    log = new PrintWriter(new FileWriter(new File(dir, "log.txt")));
    PrintWriter out = new PrintWriter(new FileWriter(new File(dir, "multiblocks.jsonl")));
    Object server = scall(cls("net.minecraft.server.MinecraftServer"), null, "func_71276_C");
    world = call(server, "func_71218_a", 0);
    air = field(cls("net.minecraft.init.Blocks"), "field_150350_a");
    Class<?> W = cls("net.minecraft.world.World"), B = cls("net.minecraft.block.Block");
    MethodHandles.Lookup LW = MethodHandles.publicLookup();
    setBlock = LW.unreflect(W.getMethod("func_147465_d", int.class, int.class, int.class, B, int.class, int.class));
    getBlock = LW.unreflect(W.getMethod("func_147439_a", int.class, int.class, int.class));
    getTE = LW.unreflect(W.getMethod("func_147438_o", int.class, int.class, int.class));
    Class<?> api = cls("gregtech.api.GregTechAPI");
    Object[] mtes = (Object[]) field(api, "METATILEENTITIES");
    machines = field(api, "sBlockMachines");
    Class<?> IC = cls("com.gtnewhorizon.structurelib.alignment.constructable.IConstructable");
    Class<?> NBT = cls("net.minecraft.nbt.NBTTagCompound"), IS = cls("net.minecraft.item.ItemStack");
    Class<?> IMTE = cls("gregtech.api.interfaces.metatileentity.IMetaTileEntity"), IGT = cls("gregtech.api.interfaces.tileentity.IGregTechTileEntity");
    MethodHandles.Lookup L = MethodHandles.publicLookup();
    baseType = L.findVirtual(IMTE, "getTileEntityBaseType", MethodType.methodType(byte.class));
    localName = L.findVirtual(IMTE, "getLocalName", MethodType.methodType(String.class));
    stackForm = L.findVirtual(IMTE, "getStackForm", MethodType.methodType(IS, long.class));
    initial = L.findVirtual(IGT, "setInitialValuesAsNBT", MethodType.methodType(void.class, NBT, short.class));
    metaOf = L.findVirtual(IGT, "getMetaTileEntity", MethodType.methodType(IMTE));
    construct = L.findVirtual(IC, "construct", MethodType.methodType(void.class, IS, boolean.class));
    TIP = cls("gregtech.api.metatileentity.implementations.MTETooltipMultiBlockBase");
    Class<?> MTB = cls("gregtech.api.util.MultiblockTooltipBuilder");
    // getTooltip is protected; privateLookupIn (Java 9+, called by reflection as this compiles for Java 8)
    // reaches it without listing the class's methods
    MethodHandles.Lookup P = (MethodHandles.Lookup) MethodHandles.class.getMethod("privateLookupIn", Class.class, MethodHandles.Lookup.class).invoke(null, TIP, MethodHandles.lookup());
    tooltip = P.findVirtual(TIP, "getTooltip", MethodType.methodType(MTB));
    structInfo = L.findVirtual(MTB, "getStructureInformation", MethodType.methodType(String[].class));
    boolean measureToo = System.getenv("DUMP_MEASURE") != null;
    int n = 0;
    for (int id = 1; id < mtes.length; id++) {
      Object m = mtes[id];
      if (m == null || !IC.isInstance(m)) continue;
      String name = "?";
      try { name = String.valueOf(localName.invoke(m)); } catch (Throwable t) { }
      String dims = null;
      try {
        if (TIP.isInstance(m)) for (String line : (String[]) structInfo.invoke(tooltip.invoke(m)))
          if (line != null && line.replaceAll("\u00a7.", "").contains("Dimensions")) { dims = line.replaceAll("\u00a7.", "").trim(); break; }
      } catch (Throwable t) { log.println(id + " " + name + " tooltip: " + t); }
      int[] a = null, b = null;
      if (measureToo) try { a = measure(m, id, 1, NBT, IC); } catch (Throwable t) { log.println(id + " " + name + " min: " + t); if (!traced) { traced = true; t.printStackTrace(log); } try { clear(); } catch (Throwable u) { } }
      if (measureToo) try { b = measure(m, id, 64, NBT, IC); } catch (Throwable t) { log.println(id + " " + name + " max: " + t); try { clear(); } catch (Throwable u) { } }
      out.println("{\"id\":" + id + ",\"name\":" + q(name) + ",\"cls\":" + q(m.getClass().getName()) + ",\"dims\":" + q(dims) + ",\"min\":" + arr(a) + ",\"max\":" + arr(b) + "}");
      out.flush(); n++;
      if (n % 20 == 0) { log.println(n + " measured"); log.flush(); }
    }
    out.close();
    log.println("done " + n); log.close();
    new FileWriter(new File(dir, "DONE")).close();
  }

  int[] measure(Object m, int id, int size, Class<?> NBT, Class<?> IC) throws Throwable {
    int base = (byte) baseType.invoke(m);
    setBlock.invoke(world, X, Y, Z, machines, base, 2);
    Object te = getTE.invoke(world, X, Y, Z);
    initial.invoke(te, NBT.newInstance(), (short) id);
    Object mte = metaOf.invoke(te);
    Object stack = stackForm.invoke(mte, 1L);
    field(stack, "field_77994_a", size);
    construct.invoke(mte, stack, false);
    int x0 = 1 << 30, y0 = x0, z0 = x0, x1 = -x0, y1 = x0 * -1, z1 = -x0, cnt = 0;
    for (int y = Y - DOWN; y <= Y + UP; y++) for (int z = Z - R; z <= Z + R; z++) for (int x = X - R; x <= X + R; x++) {
      if (getBlock.invoke(world, x, y, z) == air) continue;
      cnt++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    if (cnt > 0) for (int y = y0; y <= y1; y++) for (int z = z0; z <= z1; z++) for (int x = x0; x <= x1; x++)
      if (getBlock.invoke(world, x, y, z) != air) setBlock.invoke(world, x, y, z, air, 0, 2);
    if (cnt == 0) return new int[] { 0, 0, 0, 0, 0 };
    int clipped = x0 == X - R || x1 == X + R || z0 == Z - R || z1 == Z + R || y0 == Y - DOWN || y1 == Y + UP ? 1 : 0;
    return new int[] { x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1, cnt, clipped };
  }

  void clear() throws Throwable {
    for (int y = Y - DOWN; y <= Y + UP; y++) for (int z = Z - R; z <= Z + R; z++) for (int x = X - R; x <= X + R; x++)
      if (getBlock.invoke(world, x, y, z) != air) setBlock.invoke(world, x, y, z, air, 0, 2);
  }

  static String arr(int[] a) { return a == null ? "null" : "[" + a[0] + "," + a[1] + "," + a[2] + "," + a[3] + "," + a[4] + "]"; }
  static Class<?> cls(String n) throws Exception { return Class.forName(n); }
  static Method find(Class<?> c, String name, int n) {
    for (Class<?> k = c; k != null; k = k.getSuperclass()) {
      for (Method m : k.getDeclaredMethods()) if (m.getName().equals(name) && m.getParameterTypes().length == n) { m.setAccessible(true); return m; }
      for (Class<?> i : k.getInterfaces()) for (Method m : i.getMethods()) if (m.getName().equals(name) && m.getParameterTypes().length == n) return m;
    }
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
  static void field(Object o, String name, Object v) throws Exception {
    for (Class<?> k = o.getClass(); k != null; k = k.getSuperclass())
      try { Field f = k.getDeclaredField(name); f.setAccessible(true); f.set(o, v); return; } catch (NoSuchFieldException x) { }
    throw new NoSuchFieldException(name);
  }
  static String q(String s) {
    if (s == null) return "null";
    StringBuilder b = new StringBuilder("\"");
    for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\'); if (c >= 32) b.append(c); }
    return b.append('"').toString();
  }
}
