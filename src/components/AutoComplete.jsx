import React, { useState, useEffect, useRef, useCallback } from 'react';
import BoundaryMapping from "../assets/boundary_mapping.json";


const Autocomplete = ({
  onSelect,
  renderItem,
  placeholder = 'Search...',
  minChars = 2,
  debounceDelay = 300,
  className = '',
  queryValue='',
  dropdownClassName = '',
  itemClassName = '',
  loadingComponent = <div className="p-2 text-gray-500 absolute right-10">Loading...</div>,
  noResultsComponent = <div className="p-2 text-gray-500 ">No results found</div>,
}) => {
  // console.log("Rendering Autocomplete with queryValue:", queryValue);
  const [query, setQuery] = useState(queryValue);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const timeoutRef = useRef(null);

    // const 
    useEffect(() => {
        setQuery(queryValue);
    }, [queryValue]);

    const fetchData = useCallback((query) => {
        let results =  BoundaryMapping.map(entry => {
            let names = [entry.Province, entry.LLG, entry.District].map( name => name.toLocaleLowerCase() );


            // return a match: dist, province, llg
            return names.map((name,i) => {
              let isIncluded = name.includes(query.toLocaleLowerCase())

              return  {
                ...entry,
                isIncluded,
                fieldName: i == 0 ? 'Province' : (i == 1 ? 'LLG' : 'District'),
                matchType: isIncluded ? (i == 0 ? 'Province' : (i == 1 ? 'LLG' : 'District')) : null
              };

            }).flat().filter(nameObj => nameObj.isIncluded);

        }).flat();

        results = ['Province', 'District', 'LLG'].map(type => {
          // let data = results.filter(item => item.matchType == type);
          // remove duplicates
          let unique = [];
          if(type != 'LLG') {
            unique = [];
            results.forEach(item => {
              if(item.matchType == type && !unique.find(u => u[type] == item[type])) {
                unique.push(item);
              }
            });
          } else {
            unique = results.filter(item => item.matchType == type);
          }

          return unique
        }).flat();

        return results;

    }, [])

  // Fetch data with debounce
  useEffect(() => {
    if (query.length >= minChars) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(async () => {
        setIsLoading(true);
        try {
          const data = await fetchData(query);
          setResults(data);
          setIsDropdownOpen(Boolean(data));
          setHighlightedIndex(-1);
        } catch (error) {
          console.error('Error fetching data:', error);
          setResults([]);
          setIsDropdownOpen(false);
        } finally {
          setIsLoading(false);
        }
      }, debounceDelay);
    } else {
      setResults([]);
      setIsDropdownOpen(false);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [query, fetchData, minChars, debounceDelay]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (item) => {
    onSelect(item, (item.name || query));
    
    setQuery(item[item.fieldName] || query);
    setIsDropdownOpen(false);
  };
  
  const handleViewAll = () => {
    onSelect(results, query);
    setIsDropdownOpen(false);
    setQuery(query);    
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[highlightedIndex]);
    } 
    // else if(e.key === 'Enter' && highlightedIndex == 0) {
    //   e.preventDefault();
    //   // setIsDropdownOpen(false);
    //   onSelect(results);
    // }
    else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  // console.log(results);

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setIsDropdownOpen(true)}
        onKeyDown={handleKeyDown}
        name='query'
        id="query"
        autoComplete='off'
        placeholder={placeholder}
        className="bg-white w-[100%] text-[#86868B] h-[80%] border-[0.5px] border-[#f3f3f3] p-2 rounded-[10px] focus:outline-[0.5px] focus:outline-[#f8f8f8]"
        // className={`w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${inputClassName}`}
      />

      {isLoading ? loadingComponent : ""}

      {isDropdownOpen && (
        <div
          className={`absolute top-12 z-10 w-[220px] left-[-10px] mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto ${dropdownClassName}`}
        >
          { results.length === 0 ? (
            noResultsComponent
          ) : (
            <>
            <div
              className={`w-full p-2 cursor-pointer bg-[#022836]/80 text-white hover:bg-[#022836] hidden`}
              onClick={handleViewAll}
            >
              View All
            </div>

            {results.map((item, index) => (
              <div
                key={index}
                className={`p-2 cursor-pointer hover:bg-gray-100 ${
                  highlightedIndex === index ? 'bg-gray-100' : ''
                } ${itemClassName}`}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setHighlightedIndex(index)}
              >
                {renderItem(item)}
              </div>
            ))}

            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Autocomplete;