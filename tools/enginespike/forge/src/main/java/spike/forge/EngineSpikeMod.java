package spike.forge;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import com.caoccao.javet.interop.V8Host;
import com.caoccao.javet.interop.V8Runtime;

import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.Mod;
import cpw.mods.fml.common.event.FMLServerStartedEvent;
import cpw.mods.fml.common.event.FMLLoadCompleteEvent;
import cpw.mods.fml.relauncher.Side;

// Engine spike inside Forge (MOD-PLAN.md phase 0): once the server has started, load Javet and the planner
// bundle through Forge's class loader, build a few spike bases, log them, and stop the server.
@Mod(modid = "enginespike", version = Tags.VERSION, name = "EngineSpike", acceptedMinecraftVersions = "[1.7.10]", acceptableRemoteVersions = "*")
public class EngineSpikeMod {
    static final Logger LOG = LogManager.getLogger("enginespike");
    static final int[] BASES = { 3, 14, 1, 20 };

    // the client: once every mod has loaded (the main menu is next), run the spike, then quit the game
    @Mod.EventHandler
    public void loaded(FMLLoadCompleteEvent e) {
        if (FMLCommonHandler.instance().getSide() != Side.CLIENT) return;
        LOG.info("ENGINESPIKE side=client thread={}", Thread.currentThread().getName());
        run();
        FMLCommonHandler.instance().exitJava(0, false);
    }

    @Mod.EventHandler
    public void started(FMLServerStartedEvent e) {
        run();
        FMLCommonHandler.instance().getMinecraftServerInstance().initiateShutdown();
    }

    void run() {
        LOG.info("ENGINESPIKE java={} vm={} loader={}", System.getProperty("java.version"), System.getProperty("java.vm.name"),
            getClass().getClassLoader().getClass().getName());
        try (InputStream in = getClass().getResourceAsStream("/assets/enginespike/spike.js")) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0;) b.write(buf, 0, n);
            String src = new String(b.toByteArray(), StandardCharsets.UTF_8);
            long t0 = System.nanoTime();
            try (V8Runtime rt = V8Host.getV8Instance().createV8Runtime()) {
                rt.getExecutor(src).setResourceName("spike.js").executeVoid();
                LOG.info("ENGINESPIKE loaded in {} ms, javet loader={}", (System.nanoTime() - t0) / 1_000_000,
                    V8Runtime.class.getClassLoader().getClass().getName());
                for (int i : BASES) {
                    long t = System.nanoTime();
                    String line = rt.getExecutor("Spike.spikeBase(" + i + ")").executeString();
                    LOG.info("ENGINESPIKE base {} ms={} {}", i, (System.nanoTime() - t) / 1_000_000, line);
                }
            }
            LOG.info("ENGINESPIKE DONE");
        } catch (Throwable t) {
            LOG.error("ENGINESPIKE FAILED", t);
        }
    }
}
