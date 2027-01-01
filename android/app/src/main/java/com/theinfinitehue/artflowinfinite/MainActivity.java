package com.theinfinitehue.artflowinfinite;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PowerStatePlugin.class);
        registerPlugin(HomeRolePlugin.class);
        registerPlugin(AppInventoryPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
