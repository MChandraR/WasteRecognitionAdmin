import { ResponsiveHeatMap } from '@nivo/heatmap';

interface ConfusionMatrixProps {
  matrixData: number[][]; 
  labels: string[];
}

const ConfusionMatrix = ({ matrixData, labels }: ConfusionMatrixProps) => {
    const data = matrixData.length > 0 && matrixData[0].length > 0 ?  labels.map((label, index) => ({
        id: label,
        data: labels.map((l, i) => ({
        x: l,
        y: matrixData[index][i]
        }))
    })) : [];

    return (
        <div style={{ height: '450px' }}>
        
       <ResponsiveHeatMap
            data={data}
            margin={{ top: 60, right: 100, bottom: 20, left: 30 }}
            colors={{
                type: 'sequential',
                scheme: 'blues',
            }}
            emptyColor="#f7fbff" 
            axisTop={{
                tickSize: 5,
                tickPadding: 5,
                legend: 'Hasil Klasifikasi',
                legendPosition: 'middle',
                legendOffset: -50
            }}     
            axisLeft={null}       
            axisRight={{
                tickRotation: 0,
                tickSize: 5,
                tickPadding: 5,
                legend: 'Label Aktual',
                legendPosition: 'middle',
                legendOffset: -550,
            }}
            
            // Tambahkan properti theme di bawah ini
            theme={{
                axis: {
                    legend: {
                        text: {
                            fontWeight: 'bold', // Membuat teks keterangan sumbu menjadi tebal
                            fontSize: 16,       // Opsional: sesuaikan ukuran font jika diperlukan
                            fill: '#333333',     // Opsional: sesuaikan warna teks
                        }
                    },
                    // Jika Anda juga ingin menebalkan label/tulisan (Plastik, Kertas, dll) di setiap tick sumbu:
                    ticks: {
                        text: {
                            fontWeight: 'normal' // Ubah ke 'bold' jika label sumbu juga ingin ditebalkan
                        }
                    }
                }
            }}

            labelTextColor={(cell) => {
                let rgb = cell.color.replace('rgb', '').replace(')', '').replace('(', '').split(',')  
                let grayscale = 0.299 * parseInt(rgb[0]) + 0.587 * parseInt(rgb[1]) + 0.114 * parseInt(rgb[2]);
                console.log(grayscale, cell.value)

                if (cell.value != null && grayscale <= 150) {
                    return '#e3e5e8'
                }
                return '#616161'
            }}
        />
        </div>
    )
}

export default ConfusionMatrix;