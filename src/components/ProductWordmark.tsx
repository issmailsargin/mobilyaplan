import React from 'react';

export const PRODUCT_NAME = 'MobilyaPlan';

interface ProductWordmarkProps {
  mutedClassName?: string;
}

export const ProductWordmark: React.FC<ProductWordmarkProps> = ({
  mutedClassName = 'text-zinc-500',
}) => (
  <>
    Mobilya<span className={mutedClassName}>Plan</span>
  </>
);
