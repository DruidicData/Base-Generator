package spike;

import com.caoccao.javet.interop.V8Host;
import com.caoccao.javet.interop.V8Runtime;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

/**
 * The Javet run of Spike.java, written for Java 8 (Spike.java needs Java 17 for GraalJS). Same output lines, so
 * compare.py reads them.
 *
 *   mkdir -p target/java8 && javac -source 8 -target 8 -cp 'target/lib/*' -d target/java8 src/java8/spike/Java8Spike.java
 *   java -cp 'target/java8:target/lib/*' spike.Java8Spike out/spike-es2022.js [passes]
 */
public class Java8Spike {
  public static void main(String[] a) throws Exception {
    String file = a[0];
    int passes = a.length > 1 ? Integer.parseInt(a[1]) : 1;
    String src = new String(Files.readAllBytes(Paths.get(file)), StandardCharsets.UTF_8);
    String java = System.getProperty("java.version");
    long t0 = System.nanoTime();
    try (V8Runtime rt = V8Host.getV8Instance().createV8Runtime()) {
      rt.getExecutor(src).setResourceName(file).executeVoid();
      long loadMs = (System.nanoTime() - t0) / 1_000_000;
      int n = Integer.parseInt(rt.getExecutor("String(Spike.spikeCount())").executeString());
      long[] total = new long[passes];
      long worst = 0;
      for (int p = 0; p < passes; p++) {
        for (int i = 0; i < n; i++) {
          long t = System.nanoTime();
          String line = rt.getExecutor("Spike.spikeBase(" + i + ")").executeString();
          long ms = (System.nanoTime() - t) / 1_000_000;
          total[p] += ms;
          if (p == 0) worst = Math.max(worst, ms);
          System.out.println(line.substring(0, line.length() - 1) + ",\"engine\":\"javet\",\"java\":\"" + java
              + "\",\"pass\":" + (p + 1) + ",\"ms\":" + ms + ",\"heapPeakMB\":0}");
        }
      }
      StringBuilder s = new StringBuilder("{\"summary\":true,\"engine\":\"javet\",\"java\":\"" + java + "\",\"os\":\""
          + System.getProperty("os.name") + " " + System.getProperty("os.arch") + "\",\"loadMs\":" + loadMs
          + ",\"worstFirstPassMs\":" + worst + ",\"passMs\":[");
      for (int p = 0; p < passes; p++) s.append(p > 0 ? "," : "").append(total[p]);
      System.out.println(s.append("],\"heapPeakMB\":0}"));
    }
  }
}
