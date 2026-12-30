// Shared measured surface-detail pass for Kaldar City Level 0.
// Markings and curb lips are visual-only; cover/collision remains in the city manifest.
export function addCitySurfaceDetails(THREE, group, layout, palette) {
  if (!layout || layout.mapId !== 'CITY-01-KALDAR') throw new Error('Kaldar surface details require the city layout manifest.');
  const surfaceY = Number.isFinite(palette.surfaceY) ? palette.surfaceY : 0.05;
  const counts = { laneDashes:0, edgeLines:0, crosswalks:0, crosswalkStripes:0, curbSegments:0, roadRepairs:0, depotBayGuides:0, clinicBayOutlines:0, powerGateHazards:0, parkingBayGuides:0 };
  const box = (w,h,d,x,y,z,material,name,rotationY=0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z); mesh.rotation.y=rotationY; mesh.name=name;
    mesh.castShadow=false; mesh.receiveShadow=false; mesh.renderOrder=2; group.add(mesh); return mesh;
  };
  const vertical=layout.streets.filter(s=>s.axis==='x'&&s.route!=='alley');
  const horizontal=layout.streets.filter(s=>s.axis==='z'&&s.route!=='alley');
  const nearIntersection=(street,coordinate,radius=7)=>street.axis==='x'
    ? horizontal.some(other=>other.xMin<=street.centre&&other.xMax>=street.centre&&coordinate>=other.centre-radius&&coordinate<=other.centre+radius)
    : vertical.some(other=>other.zMin<=street.centre&&other.zMax>=street.centre&&coordinate>=other.centre-radius&&coordinate<=other.centre+radius);
  // Dashed centre lines and edge guides stop ahead of all junctions.
  for(const street of layout.streets){
    if(street.route==='alley'||street.width<7)continue;
    if(street.axis==='x'){
      for(let z=street.zMin+7;z<street.zMax-4;z+=12){if(nearIntersection(street,z,7))continue;const main=['west','central','east'].includes(street.route);box(.16,.035,3.1,street.centre,surfaceY+.018,z,main?palette.lineYellow:palette.lineWhite,'ROAD_LANE_DASH_'+street.id+'_'+counts.laneDashes++);}
      for(const side of [-1,1]){const edgeX=street.centre+side*(street.width/2-.42);for(let z=street.zMin+7;z<street.zMax-5;z+=15){if(nearIntersection(street,z,7))continue;box(.11,.03,8.5,edgeX,surfaceY+.016,z,palette.lineWhite,'ROAD_EDGE_'+street.id+'_'+counts.edgeLines++);}}
    }else{
      for(let x=street.xMin+7;x<street.xMax-4;x+=12){if(nearIntersection(street,x,7))continue;box(3.1,.035,.16,x,surfaceY+.018,street.centre,palette.lineWhite,'ROAD_LANE_DASH_'+street.id+'_'+counts.laneDashes++);}
      for(const side of [-1,1]){const edgeZ=street.centre+side*(street.width/2-.42);for(let x=street.xMin+7;x<street.xMax-5;x+=15){if(nearIntersection(street,x,7))continue;box(8.5,.03,.11,x,surfaceY+.016,edgeZ,palette.lineWhite,'ROAD_EDGE_'+street.id+'_'+counts.edgeLines++);}}
    }
  }
  // Six zebra crossings at west/central/east routes against the north/south cross streets.
  for(const road of vertical.filter(s=>['west','central','east'].includes(s.route))){
    for(const cross of horizontal.filter(s=>s.route==='cross')){
      if(cross.xMin>road.centre||cross.xMax<road.centre||cross.centre<road.zMin||cross.centre>road.zMax)continue;
      counts.crosswalks++;
      for(let stripe=-2;stripe<=2;stripe++){box(Math.max(2,road.width-1.1),.038,.48,road.centre,surfaceY+.023,cross.centre+stripe*.88,palette.lineWhite,'CROSSWALK_'+road.id+'_'+cross.id+'_'+(stripe+2));counts.crosswalkStripes++;}
      box(Math.max(2,road.width-1.1),.035,.2,road.centre,surfaceY+.022,cross.centre-3.1,palette.lineWhite,'CROSSWALK_STOP_'+road.id+'_'+cross.id+'_N');
      box(Math.max(2,road.width-1.1),.035,.2,road.centre,surfaceY+.022,cross.centre+3.1,palette.lineWhite,'CROSSWALK_STOP_'+road.id+'_'+cross.id+'_S');
    }
  }
  // Segmented low curb lips, with open gaps at street and alley intersections.
  for(const street of layout.streets){if(street.route==='alley')continue;
    if(street.axis==='x'){for(const side of [-1,1]){const x=street.centre+side*street.width/2;for(let z=street.zMin+5;z<street.zMax-5;z+=15){if(nearIntersection(street,z,8))continue;const len=Math.min(10,street.zMax-z-3);if(len<4)continue;box(.2,.12,len,x,surfaceY+.06,z+len/2,palette.curb,'CURB_'+street.id+'_'+counts.curbSegments++);}}}
    else{for(const side of [-1,1]){const z=street.centre+side*street.width/2;for(let x=street.xMin+5;x<street.xMax-5;x+=15){if(nearIntersection(street,x,8))continue;const len=Math.min(10,street.xMax-x-3);if(len<4)continue;box(len,.12,.2,x+len/2,surfaceY+.06,z,palette.curb,'CURB_'+street.id+'_'+counts.curbSegments++);}}}
  }
  const repairs=[[-94,-126],[-90,-9],[-95,114],[-3,-119],[3,111],[94,-112],[90,116],[-89,42],[94,-43]];
  for(const[index,[x,z]]of repairs.entries()){box(2.1,.026,1.15,x,surfaceY+.012,z,palette.roadRepair,'ASPHALT_REPAIR_'+index);counts.roadRepairs++;}
  for(const bus of layout.props.filter(p=>p.type==='bus')){const[x,z]=bus.position,[w,d]=bus.size;for(const side of [-1,1]){box(.12,.03,d+1.25,x+side*(w/2+.32),surfaceY+.016,z,palette.lineWhite,'DEPOT_BAY_EDGE_'+bus.id+'_'+side);counts.depotBayGuides++;}}
  const ambulance=layout.props.find(p=>p.type==='ambulance');
  if(ambulance){const[x,z]=ambulance.position,[w,d]=ambulance.size;box(w+1.4,.03,.12,x,surfaceY+.016,z-d/2-.58,palette.lineWhite,'CLINIC_AMBULANCE_APRON_N');box(w+1.4,.03,.12,x,surfaceY+.016,z+d/2+.58,palette.lineWhite,'CLINIC_AMBULANCE_APRON_S');box(.12,.03,d+1.25,x-w/2-.64,surfaceY+.016,z,palette.lineWhite,'CLINIC_AMBULANCE_APRON_W');box(.12,.03,d+1.25,x+w/2+.64,surfaceY+.016,z,palette.lineWhite,'CLINIC_AMBULANCE_APRON_E');counts.clinicBayOutlines=4;}
  for(const gateX of [-25,25])for(let offset=-3;offset<=3;offset+=1.2){box(.48,.035,.2,gateX+offset,surfaceY+.02,86.4,palette.hazard,'POWER_GATE_HATCH_'+gateX+'_'+offset,Math.PI/4);counts.powerGateHazards++;}
  for(const car of layout.props.filter(p=>p.type==='car')){const[x,z]=car.position,[w,d]=car.size;box(.12,.03,d+1.05,x-w/2-.38,surfaceY+.016,z,palette.lineWhite,'PARKING_BAY_W_'+car.id);box(.12,.03,d+1.05,x+w/2+.38,surfaceY+.016,z,palette.lineWhite,'PARKING_BAY_E_'+car.id);counts.parkingBayGuides+=2;}
  return {...counts,visualOnly:true};
}
