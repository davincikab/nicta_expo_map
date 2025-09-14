import { useCallback, useEffect, useState } from 'react';
import './App.css'
import Navbar from './components/Navbar'
import MapComponent from './components/Map'
import Sidebar from './components/Sidebar';
import BoundaryMapping from "./assets/boundary_mapping.json";

import * as Coverage from "./constants";
import * as xlsx from "xlsx";

const uniqueItems = (values, key) => {
  return [...new Set(values.map(item => item[key]))];
}

const CoverageMapping = (values, isProvince) => {
  const mappedObject = {};
  // let 
  let fieldName = isProvince ? 'Province' : 'District';
  
  [...new Set(values.map(item => item[fieldName]))].forEach((a) => {
    let obj = {};

    if(isProvince) {
      let districts = values.filter(item => item['Province'] == a).map(item => item['District']);
      let llgs = values.filter(item => item['Province'] == a).map(item => item['LLG']);

      obj['Dist'] = [...new Set(districts)]
      obj['llg'] = [...new Set(llgs)];

      obj['population'] = Math.random() * 100;
      obj['area'] = Math.random() * 10
    } else {
      let llgs = values.filter(item => item['District'] == a).map(item => item['LLG']);
      obj['llg'] = [...new Set(llgs)];

      obj['population'] = Math.random() * 100;
      obj['area'] = Math.random() * 10
    }
    

    mappedObject[a] = obj;
  });

  return mappedObject;
}



function App() {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("Mobile");

  const [state, setState] = useState({
    province:null,
    district:null,
    activeLevel:'',
    districtLlg:[],
    activeCoverages:[...Object.keys(Coverage[activeTab])],
    sheetData:{},
    mapState:{
      activeBoundary:'Prov',
      hoverInfo:null,
      clickedFeature:null,
      activeLevel:"province",
      districts:[],
      activeProvince:null,
      activeDistrict:null,
    }
  });


  const loadData = useCallback(async () => {
    // console.log("Data");
    
    try {

      const response = await fetch("./summary_update.xlsx").then(res => res.arrayBuffer());
      const workbook = xlsx.read(response, {type:"binary", cellDates: true, dateNF:"dd/mm/yy"})
      const sheets = processWorkbook(workbook);
      console.log(sheets);

      setState(prevState => ({ ...prevState, sheetData:sheets }));

    } catch (error) {
     console.log(error); 
    }
  }, []);

  const processWorkbook = (workbook) => {
        let sheetsNames = [...workbook.SheetNames];
        let sheets = {};
    
        sheetsNames.forEach(sheetName => {
          let name = sheetName.split("_").slice(0,2).join("_");
          sheets[name] = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { cellDates:true, dateNF:"dd/mm/yy" });
        });
    
        return sheets;
  }
  useEffect(() => {
    console.log("loading Data");
    loadData();
  }, [loadData])


  const updateCoverage = (coverages) => {
    setState(prevState => ({...prevState, activeCoverages:coverages}));
  }

  const updateMapState = (mapState) => {
    setState(prevState => ({...prevState, mapState:{...mapState}}));
  }

   useEffect(() => {
      updateCoverage(Object.keys(Coverage[activeTab]))
    }, [activeTab])

  const provinces = CoverageMapping(BoundaryMapping, true);
  const districtMapping = CoverageMapping(BoundaryMapping, false)
  // console.log(provinces);

  // const
  
  // console.log(state);

  return (
    <div className='w-full h-full'>
      <Navbar />

      <div className="map-container w-full flex relative h-[calc(100vh-80px)] overflow-x-hidden">
        <div className={ (!isOpen ? "w-full" : "w-[70%]") + " h-full"}>
          <MapComponent 
            isOpen={isOpen}
            activeTab={activeTab} 
            boundaryMapping={provinces}
            boundaryMappingDist={districtMapping}

            updateCoverage={updateCoverage}
            activeCoverages={state.activeCoverages}
            mapState={state.mapState}
            updateMapState={updateMapState}
          />

        </div>
        
        <Sidebar 
          isOpen={isOpen} 
          setIsOpen={setIsOpen}
          activeTab={activeTab}
          setActiveTab={setActiveTab} 

          mapState={state.mapState}
          boundaryMapping={provinces}
          boundaryMappingDist={districtMapping}
          activeCoverages={state.activeCoverages}
          sheetData={state.sheetData}
        />
      </div>
      
    </div>
  )
}

export default App
