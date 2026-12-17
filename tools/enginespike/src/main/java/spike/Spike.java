package spike;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryPoolMXBean;
import java.lang.management.MemoryType;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Engine spike (MOD-PLAN.md phase 0). Loads a bundle from tools/enginespike/build.mjs into one JavaScript engine
 * and runs every spike base, printing one JSON line per base (the bundle's own line plus the engine, Java version,
 * time and memory), then a summary line.
 *
 *   java -cp 'target/classes:target/lib/*' spike.Spike ENGINE BUNDLE [passes]
 *
 * ENGINE: rhino (compiled to JVM bytecode), rhino-interp (Rhino's interpreter), graal, javet.
 * passes: how many times to run the whole set (default 1); later passes show the engine once warmed up.
 */
public class Spike {
  interface Engine extends AutoCloseable {
    void load(String script, String name) throws Exception;
    String call(String expr) throws Exception;
    default String extra() { return ""; }
    @Override default void close() throws Exception {}
  }

  public static void main(String[] a) throws Exception {
    String which = a[0];
    Path bundle = Path.of(a[1]);
    int passes = a.length > 2 ? Integer.parseInt(a[2]) : 1;
    String src = Files.readString(bundle, StandardCharsets.UTF_8);
    String java = System.getProperty("java.version");
    long t0 = System.nanoTime();
    try (Engine e = open(which)) {
      e.load(src, bundle.getFileName().toString());
      long loadMs = (System.nanoTime() - t0) / 1_000_000;
      int n = Integer.parseInt(e.call("String(Spike.spikeCount())"));
      long[] total = new long[passes];
      long worst = 0;
      for (int p = 0; p < passes; p++) {
        for (int i = 0; i < n; i++) {
          long t = System.nanoTime();
          String line = e.call("Spike.spikeBase(" + i + ")");
          long ms = (System.nanoTime() - t) / 1_000_000;
          total[p] += ms;
          if (p == 0) worst = Math.max(worst, ms);
          System.out.println(line.substring(0, line.length() - 1)
              + ",\"engine\":\"" + which + "\",\"java\":\"" + java + "\",\"pass\":" + (p + 1) + ",\"ms\":" + ms
              + ",\"heapPeakMB\":" + heapPeakMB() + e.extra() + "}");
        }
      }
      StringBuilder s = new StringBuilder("{\"summary\":true,\"engine\":\"" + which + "\",\"java\":\"" + java
          + "\",\"os\":\"" + System.getProperty("os.name") + " " + System.getProperty("os.arch") + "\",\"bundle\":\""
          + bundle.getFileName() + "\",\"loadMs\":" + loadMs + ",\"worstFirstPassMs\":" + worst + ",\"passMs\":[");
      for (int p = 0; p < passes; p++) s.append(p > 0 ? "," : "").append(total[p]);
      System.out.println(s.append("],\"heapPeakMB\":").append(heapPeakMB()).append(e.extra()).append("}"));
    }
  }

  static long heapPeakMB() {
    long b = 0;
    for (MemoryPoolMXBean m : ManagementFactory.getMemoryPoolMXBeans())
      if (m.getType() == MemoryType.HEAP && m.getPeakUsage() != null) b += m.getPeakUsage().getUsed();
    return b >> 20;
  }

  static Engine open(String which) throws Exception {
    switch (which) {
      case "rhino": return new RhinoEngine(false);
      case "rhino-interp": return new RhinoEngine(true);
      case "graal": return new GraalEngine();
      case "javet": return new JavetEngine();
      default: throw new IllegalArgumentException("engine: rhino, rhino-interp, graal or javet");
    }
  }

  static class RhinoEngine implements Engine {
    final org.mozilla.javascript.Context cx;
    final org.mozilla.javascript.Scriptable scope;
    RhinoEngine(boolean interpreted) {
      cx = org.mozilla.javascript.Context.enter();
      cx.setLanguageVersion(org.mozilla.javascript.Context.VERSION_ECMASCRIPT);
      cx.setInterpretedMode(interpreted);
      scope = cx.initStandardObjects();
    }
    public void load(String script, String name) { cx.evaluateString(scope, script, name, 1, null); }
    public String call(String expr) { return org.mozilla.javascript.Context.toString(cx.evaluateString(scope, expr, "call", 1, null)); }
    public void close() { org.mozilla.javascript.Context.exit(); }
  }

  static class GraalEngine implements Engine {
    final org.graalvm.polyglot.Context cx = org.graalvm.polyglot.Context.newBuilder("js")
        .option("engine.WarnInterpreterOnly", String.valueOf(System.getenv("GRAAL_WARN") != null)).build();
    public void load(String script, String name) throws Exception {
      System.err.println("graal runtime: " + cx.getEngine().getImplementationName());
      cx.eval(org.graalvm.polyglot.Source.newBuilder("js", script, name).build());
    }
    public String call(String expr) { return cx.eval("js", expr).asString(); }
    public void close() { cx.close(); }
  }

  static class JavetEngine implements Engine {
    final com.caoccao.javet.interop.V8Runtime rt;
    JavetEngine() throws Exception {
      rt = com.caoccao.javet.interop.V8Host.getV8Instance().createV8Runtime();
    }
    public void load(String script, String name) throws Exception { rt.getExecutor(script).setResourceName(name).executeVoid(); }
    public String call(String expr) throws Exception { return rt.getExecutor(expr).executeString(); }
    public String extra() {
      try { return ",\"v8HeapMB\":" + (rt.getV8HeapStatistics().get().getUsedHeapSize() >> 20); } catch (Exception e) { return ""; }
    }
    public void close() throws Exception { rt.close(); }
  }
}
