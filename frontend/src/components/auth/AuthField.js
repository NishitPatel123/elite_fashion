import React from 'react';

const AuthField = ({
  id,
  name,
  label,
  type = 'text',
  icon: Icon,
  value,
  onChange,
  placeholder,
  autoComplete,
  required = true,
  rightAdornment,
  testId
}) => {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.32em] text-[#5A463B]"
      >
        {label}
      </label>
      <div className="flex items-center gap-3 rounded-[1.15rem] border border-[#E7DDD2] bg-[#FFFCFA] px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-all duration-300 focus-within:border-[#A0522D] focus-within:bg-white focus-within:shadow-[0_10px_25px_rgba(160,82,45,0.08)]">
        {Icon && <Icon size={18} className="shrink-0 text-[#A0522D]" />}
        <input
          id={id}
          name={name}
          type={type}
          required={required}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          className="w-full bg-transparent text-sm text-[#171311] outline-none placeholder:text-[#9A918B]"
          placeholder={placeholder}
          data-testid={testId}
        />
        {rightAdornment}
      </div>
    </div>
  );
};

export default AuthField;
