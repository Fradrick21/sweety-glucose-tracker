const StatCard = ({
  title,
  value,
  unit,
  icon: Icon,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">

      <div className="flex items-center justify-between mb-4">

        <p className="text-sm text-slate-500 font-medium">
          {title}
        </p>

        <div className="bg-teal-50 text-teal-700 rounded-xl p-2.5">
          <Icon size={20} />
        </div>

      </div>

      <div className="flex items-baseline gap-2">
        <h2 className="text-3xl font-bold">
          {value}
        </h2>

        <span className="text-xs text-slate-500">
          {unit}
        </span>
      </div>

    </div>
  );
};

export default StatCard;